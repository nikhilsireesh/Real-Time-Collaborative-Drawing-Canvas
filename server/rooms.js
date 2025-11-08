const { create } = require('./drawing-state');

const rooms = new Map();

function getRoom(id = 'default') {
  if (!rooms.has(id)) {
    rooms.set(id, {
      id,
      state: create(),
      users: new Map()
    });
  }
  return rooms.get(id);
}

module.exports = { getRoom };
