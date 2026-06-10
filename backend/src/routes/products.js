const express = require('express');
const router  = express.Router();
const pool    = require('../db');
const { broadcastBid } = require('../socket/index');
const { tryLock, atomicBid, warmupAuction, endAuctionCache, cancelAuctionCache } = require('../redis');

const timers = new Map();

function scheduleAuctionEnd(productId, endTime) {
  if (timers.has(productId)) clearTimeout(timers.get(productId));
  const delay = endTime.getTime() - Date.now();
  if (delay <= 0) return;
  const timer = setTimeout(async () => {
    try {
      const [products] = await pool.query(
        'SELECT * FROM products WHERE id = ? AND status = ?',
        [productId, 'ongoing']
      );
      if (products.length === 0) { timers.delete(productId); return; }
      const p = products[0];

      await pool.query(
        `UPDATE products SET status = 'ended', end_time = NOW(), updated_at = NOW() WHERE id = ?`,
        [productId]
      );

      await endAuctionCache(productId);

      if (p.winner_id && Number(p.current_price) > 0) {
        await pool.query(
          `INSERT INTO orders (product_id, user_id, final_price) VALUES (?, ?, ?)`,
          [productId, p.winner_id, p.current_price]
        );
      }

      broadcastBid(productId, { productId, ended: true, type: 'timeUp' });
      timers.delete(productId);
    } catch (e) { console.error('自动结束失败:', e); }
  }, delay);
  timers.set(productId, timer);
}

// ============================================================
// POST /api/products   商家创建竞拍商品
// ============================================================
router.post('/', async (req, res) => {
  try {
    const { name, image_url, description, start_price, increment, ceiling_price, duration } = req.body;

    if (!name || !increment) {
      return res.status(400).json({ error: '商品名称和加价幅度为必填项' });
    }

    const [result] = await pool.query(
      `INSERT INTO products (name, image_url, description, start_price, increment, ceiling_price, duration, current_price)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [name, image_url || '', description || '', start_price || 0, increment, ceiling_price || null, duration || 300, start_price || 0]
    );

    res.status(201).json({ message: '商品创建成功', productId: result.insertId });
  } catch (err) {
    console.error('创建商品失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// ============================================================
// GET /api/products    商品列表
// ============================================================
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM products ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    console.error('查询商品列表失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// ============================================================
// GET /api/products/:id   商品详情
// ============================================================
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: '商品不存在' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error('查询商品详情失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// ============================================================
// PUT /api/products/:id/start   商家开始竞拍
// ============================================================
router.put('/:id/start', async (req, res) => {
  try {
    const [products] = await pool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
    if (products.length === 0) {
      return res.status(404).json({ error: '商品不存在' });
    }
    if (products[0].status !== 'pending') {
      return res.status(400).json({ error: '只能开始未开始的竞拍' });
    }

    const now   = new Date();
    const endTime = new Date(now.getTime() + Number(products[0].duration) * 1000);

    await pool.query(
      `UPDATE products SET status = 'ongoing', start_time = ?, end_time = ?, updated_at = NOW() WHERE id = ?`,
      [now, endTime, req.params.id]
    );

    warmupAuction(Number(req.params.id), {
      currentPrice: Number(products[0].current_price),
      endTime: endTime.getTime(),
      status: 'ongoing'
    });

    scheduleAuctionEnd(Number(req.params.id), endTime);

    res.json({ message: '竞拍已开始', startTime: now, endTime: endTime });
  } catch (err) {
    console.error('开始竞拍失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// ============================================================
// POST /api/products/:id/bid    用户出价 (Redis Lua 原子)
// ============================================================
router.post('/:id/bid', async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id, amount } = req.body;

    if (!user_id) {
      return res.status(400).json({ error: '请提供 user_id' });
    }

    const lockKey = 'bid_lock:' + id + ':' + user_id;
    const locked = await tryLock(lockKey, 2);
    if (!locked) {
      return res.status(429).json({ error: '操作过于频繁，请稍后再试' });
    }

    const [products] = await pool.query('SELECT increment, ceiling_price, name FROM products WHERE id = ?', [id]);
    if (products.length === 0) {
      return res.status(404).json({ error: '商品不存在' });
    }

    const { increment, ceiling_price, name } = products[0];
    const serverNow = Date.now();

    const result = await atomicBid(
      Number(id),
      Number(amount),
      Number(increment),
      ceiling_price ? Number(ceiling_price) : 0,
      serverNow
    );

    if (!result.success) {
      const errMap = {
        AUCTION_NOT_ACTIVE: '竞拍未在进行中',
        AUCTION_ENDED: '竞拍已结束',
        BELOW_MINIMUM: '出价必须 ≥ ¥' + result.price,
        ABOVE_CEILING: '出价不能超过封顶价 ¥' + result.price
      };
      return res.status(400).json({ error: errMap[result.code] || result.code });
    }

    const delayed = result.delayed;
    const newEndTime = new Date(result.endTime);
    const hitCeiling = result.code === 'CEILING_DEAL';

    const [users] = await pool.query('SELECT nickname FROM users WHERE id = ?', [user_id]);
    const nickname = users.length > 0 ? users[0].nickname : '匿名用户';

    setImmediate(async () => {
      try {
        if (hitCeiling) {
          await pool.query(
            `UPDATE products SET status = 'ended', current_price = ?, winner_id = ?, end_time = NOW(), updated_at = NOW() WHERE id = ?`,
            [amount, user_id, id]
          );
          if (timers.has(Number(id))) { clearTimeout(timers.get(Number(id))); timers.delete(Number(id)); }
        } else {
          await pool.query(
            `UPDATE products SET current_price = ?, winner_id = ?, end_time = ?, updated_at = NOW() WHERE id = ?`,
            [amount, user_id, newEndTime, id]
          );
        }
        await pool.query(
          `INSERT INTO bids (product_id, user_id, amount) VALUES (?, ?, ?)`,
          [id, user_id, amount]
        );
        if (hitCeiling && amount > 0) {
          await pool.query(
            `INSERT INTO orders (product_id, user_id, final_price) VALUES (?, ?, ?)`,
            [id, user_id, amount]
          );
        }
      } catch (e) { console.error('异步持久化失败:', e); }
    });

    broadcastBid(Number(id), {
      currentPrice: result.price,
      bidder: nickname,
      productId: Number(id),
      ended: hitCeiling,
      type: hitCeiling ? 'ceilingDeal' : 'bid',
      delayed: delayed,
      newEndTime: delayed ? newEndTime.toISOString() : null
    });

    if (delayed) {
      scheduleAuctionEnd(Number(id), newEndTime);
    }

    res.json({
      success: true,
      currentPrice: result.price,
      productId: Number(id),
      ended: hitCeiling,
      type: hitCeiling ? 'ceilingDeal' : 'bid',
      delayed: delayed,
      newEndTime: delayed ? newEndTime.toISOString() : null
    });
  } catch (err) {
    console.error('出价失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// ============================================================
// PUT /api/products/:id/end     结束竞拍
// ============================================================
router.put('/:id/end', async (req, res) => {
  try {
    const pid = Number(req.params.id);
    const [products] = await pool.query('SELECT * FROM products WHERE id = ?', [pid]);
    if (products.length === 0) {
      return res.status(404).json({ error: '商品不存在' });
    }

    const product = products[0];
    if (product.status !== 'ongoing') {
      return res.status(400).json({ error: '只能结束进行中的竞拍' });
    }

    if (timers.has(pid)) { clearTimeout(timers.get(pid)); timers.delete(pid); }

    await pool.query(
      `UPDATE products SET status = 'ended', end_time = NOW(), updated_at = NOW() WHERE id = ?`,
      [pid]
    );

    endAuctionCache(pid);

    if (product.winner_id && product.current_price > 0) {
      await pool.query(
        `INSERT INTO orders (product_id, user_id, final_price) VALUES (?, ?, ?)`,
        [pid, product.winner_id, product.current_price]
      );
    }

    broadcastBid(pid, { currentPrice: product.current_price, bidder: '系统', productId: pid, ended: true, type: 'timeUp' });

    res.json({ message: '竞拍已结束', winnerId: product.winner_id, finalPrice: product.current_price });
  } catch (err) {
    console.error('结束竞拍失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// ============================================================
// GET /api/products/:id/leaderboard    排行榜
// ============================================================
router.get('/:id/leaderboard', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.amount, u.nickname, b.user_id
       FROM bids b JOIN users u ON b.user_id = u.id
       WHERE b.product_id = ?
       AND b.id IN (
         SELECT MAX(b2.id) FROM bids b2 WHERE b2.product_id = ? GROUP BY b2.user_id
       )
       ORDER BY b.amount DESC, b.created_at ASC
       LIMIT 5`,
      [req.params.id, req.params.id]
    );
    res.json(rows);
  } catch (err) {
    console.error('查询排行榜失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// ============================================================
// PUT /api/products/:id/cancel   商家取消竞拍
// ============================================================
router.put('/:id/cancel', async (req, res) => {
  try {
    const pid = Number(req.params.id);
    const [products] = await pool.query('SELECT * FROM products WHERE id = ?', [pid]);
    if (products.length === 0) {
      return res.status(404).json({ error: '商品不存在' });
    }
    if (products[0].status !== 'ongoing') {
      return res.status(400).json({ error: '只能取消进行中的竞拍' });
    }

    if (timers.has(pid)) { clearTimeout(timers.get(pid)); timers.delete(pid); }

    await pool.query(
      `UPDATE products SET status = 'cancelled', end_time = NOW(), updated_at = NOW() WHERE id = ?`,
      [pid]
    );

    cancelAuctionCache(pid);

    broadcastBid(pid, { productId: pid, ended: true, type: 'cancelled' });
    res.json({ message: '竞拍已取消' });
  } catch (err) {
    console.error('取消竞拍失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// ============================================================
// PUT /api/products/:id    修改未开始竞拍规则
// ============================================================
router.put('/:id', async (req, res) => {
  try {
    const pid = Number(req.params.id);
    const [products] = await pool.query('SELECT * FROM products WHERE id = ?', [pid]);
    if (products.length === 0) {
      return res.status(404).json({ error: '商品不存在' });
    }
    if (products[0].status !== 'pending') {
      return res.status(400).json({ error: '只能修改未开始的竞拍' });
    }

    const { name, image_url, description, start_price, increment, ceiling_price, duration, delay_enabled, delay_seconds } = req.body;
    const updates = [];
    const values = [];

    if (name !== undefined)          { updates.push('name = ?');          values.push(name); }
    if (image_url !== undefined)     { updates.push('image_url = ?');     values.push(image_url); }
    if (description !== undefined)   { updates.push('description = ?');   values.push(description); }
    if (start_price !== undefined)   { updates.push('start_price = ?');   values.push(start_price); updates.push('current_price = ?'); values.push(start_price); }
    if (increment !== undefined)     { updates.push('increment = ?');     values.push(increment); }
    if (ceiling_price !== undefined) { updates.push('ceiling_price = ?'); values.push(ceiling_price); }
    if (duration !== undefined)      { updates.push('duration = ?');      values.push(duration); }

    if (updates.length === 0) {
      return res.status(400).json({ error: '没有要修改的字段' });
    }

    values.push(pid);
    await pool.query(`UPDATE products SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ?`, values);

    res.json({ message: '修改成功' });
  } catch (err) {
    console.error('修改商品失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

// ============================================================
// DELETE /api/products/:id    删除商品（仅未开始状态）
// ============================================================
router.delete('/:id', async (req, res) => {
  try {
    const pid = Number(req.params.id);
    const [products] = await pool.query('SELECT * FROM products WHERE id = ?', [pid]);
    if (products.length === 0) {
      return res.status(404).json({ error: '商品不存在' });
    }
    if (products[0].status !== 'pending') {
      return res.status(400).json({ error: '只能删除未开始的商品' });
    }
    await pool.query('DELETE FROM products WHERE id = ?', [pid]);
    res.json({ message: '删除成功' });
  } catch (err) {
    console.error('删除商品失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
