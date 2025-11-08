// Lightweight wrapper for Socket.io client
const SocketClient = (function () {
  let socket = null;

  function connect() {
    socket = io();
    return socket;
  }

  return { connect };
})();
