const path = require('path');
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { getRoom } = require('./rooms');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*'
  }
});

const CLIENT_DIR = path.join(__dirname, '..', 'client');
app.use(express.static(CLIENT_DIR));

io.on('connection', (socket) => {
  const roomId = 'default';
  const room = getRoom(roomId);
  const userId = socket.id;
  // assign a random color for the user
  const color = `hsl(${Math.floor(Math.random() * 360)}, 70%, 50%)`;
  room.users.set(userId, { id: userId, color });

  // send current state & users
  socket.emit('init', { userId, color, state: room.state.getState(), users: Array.from(room.users.values()) });
  socket.broadcast.emit('user-joined', { id: userId, color });

  socket.on('stroke:new', (op) => {
    op.id = op.id || generateId();
    room.state.addOperation(op);
    io.emit('stroke:added', op);
  });

  socket.on('stroke:points', (payload) => {
    // transient points during a stroke for near-real-time
    // broadcast to others
    socket.broadcast.emit('stroke:points', payload);
  });

  socket.on('cursor', (c) => {
    c.id = userId;
    socket.broadcast.emit('cursor', c);
  });

  socket.on('undo', () => {
    const op = room.state.undo();
    if (op) io.emit('op:undo', { id: op.id });
  });

  socket.on('redo', () => {
    const op = room.state.redo();
    if (op) io.emit('op:redo', { op });
  });

  socket.on('request_state', () => {
    socket.emit('state', room.state.getState());
  });

  socket.on('disconnect', () => {
    room.users.delete(userId);
    socket.broadcast.emit('user-left', { id: userId });
  });
});

const DEFAULT_PORT = parseInt(process.env.PORT, 10) || 3000;
const MAX_PORT_RETRIES = 10;

function startServer(port, retriesLeft = MAX_PORT_RETRIES) {
  function onError(err) {
    if (err && err.code === 'EADDRINUSE' && retriesLeft > 0) {
      console.warn(`Port ${port} is in use, trying port ${port + 1}... (${retriesLeft - 1} retries left)`);
      // remove this listener before retrying
      server.removeListener('error', onError);
      // small delay before retrying to allow OS to settle
      setTimeout(() => startServer(port + 1, retriesLeft - 1), 200);
      return;
    }
    console.error('Failed to start server:', err);
    process.exit(1);
  }

  server.once('error', onError);
  server.listen(port, () => {
    server.removeListener('error', onError);
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer(DEFAULT_PORT);

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}
