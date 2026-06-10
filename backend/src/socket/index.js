const { Server } = require('socket.io');

let io = null;

function broadcastUserCount(productId) {
  if (!io) return;
  const room = 'product_' + productId;
  const count = io.sockets.adapter.rooms.get(room)?.size || 0;
  io.to(room).emit('userCount', { count });
}

function initSocket(server) {
  io = new Server(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
    pingTimeout: 10000,
    pingInterval: 25000,
    connectTimeout: 10000,
    maxHttpBufferSize: 1e6,
    transports: ['websocket', 'polling']
  });

  io.on('connection', (socket) => {
    console.log('用户已连接: ' + socket.id);

    socket.on('joinRoom', (productId) => {
      const room = 'product_' + productId;
      socket.join(room);
      console.log('用户 ' + socket.id + ' 加入房间 ' + room);
      broadcastUserCount(productId);
    });

    socket.on('leaveRoom', (productId) => {
      const room = 'product_' + productId;
      socket.leave(room);
      console.log('用户 ' + socket.id + ' 离开房间 ' + room);
      broadcastUserCount(productId);
    });

    socket.on('disconnect', () => {
      console.log('用户已断开: ' + socket.id);
    });
  });

  console.log('Socket.IO 已启动');
}

function broadcastBid(productId, data) {
  if (io) {
    io.to('product_' + productId).emit('newBid', data);
  }
}

module.exports = { initSocket, broadcastBid };
