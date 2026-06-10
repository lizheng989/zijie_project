const express = require('express');
const router  = express.Router();
const pool    = require('../db');

router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT o.*, p.name AS product_name, u.nickname AS winner_name
       FROM orders o
       LEFT JOIN products p ON o.product_id = p.id
       LEFT JOIN users u ON o.user_id = u.id
       ORDER BY o.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error('查询订单失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

router.put('/:id/pay', async (req, res) => {
  try {
    const [result] = await pool.query(
      `UPDATE orders SET status = 'paid', updated_at = NOW() WHERE id = ?`,
      [req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: '订单不存在' });
    }
    res.json({ message: '支付成功' });
  } catch (err) {
    console.error('支付失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
