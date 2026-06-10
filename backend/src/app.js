const express = require('express');
const http    = require('http');
const cors    = require('cors');
require('dotenv').config();

const app    = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ ok: true, time: new Date().toISOString() });
});

const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const historyRoutes = require('./routes/history');
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/history', historyRoutes);

const { initSocket } = require('./socket/index');
initSocket(server);

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log('后端服务已启动: http://localhost:' + PORT);
});
