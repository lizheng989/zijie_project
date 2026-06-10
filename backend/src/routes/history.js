const express = require('express');
const router  = express.Router();
const pool    = require('../db');

router.get('/:userId', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT b.*, p.name AS product_name, p.status AS product_status
       FROM bids b
       JOIN products p ON b.product_id = p.id
       WHERE b.user_id = ?
       ORDER BY b.created_at DESC
       LIMIT 50`,
      [req.params.userId]
    );
    res.json(rows);
  } catch (err) {
    console.error('查询竞拍记录失败:', err);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

module.exports = router;
