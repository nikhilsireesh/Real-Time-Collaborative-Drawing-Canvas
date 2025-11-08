// App wiring: initialize socket, canvas manager, and UI
document.addEventListener('DOMContentLoaded', () => {
  const socket = SocketClient.connect();
  const canvasEl = document.getElementById('canvas');
  const cm = new CanvasManager(canvasEl, socket);

  // UI elements
  const btnBrush = document.getElementById('tool-brush');
  const btnEraser = document.getElementById('tool-eraser');
  const colorEl = document.getElementById('color');
  const sizeEl = document.getElementById('size');
  const undoBtn = document.getElementById('undo');
  const redoBtn = document.getElementById('redo');
  const usersDiv = document.getElementById('users');

  btnBrush.addEventListener('click', () => { cm.setTool('brush'); btnBrush.classList.add('active'); btnEraser.classList.remove('active'); });
  btnEraser.addEventListener('click', () => { cm.setTool('eraser'); btnBrush.classList.remove('active'); btnEraser.classList.add('active'); });
  colorEl.addEventListener('input', (e) => cm.setColor(e.target.value));
  // palette swatches
  const swatches = document.querySelectorAll('.swatch');
  function selectSwatch(el) {
    swatches.forEach(s => s.classList.remove('selected'));
    if (el) el.classList.add('selected');
    const c = el ? el.dataset.color : colorEl.value;
    colorEl.value = c;
    cm.setColor(c);
  }
  swatches.forEach(s => s.addEventListener('click', (ev) => selectSwatch(ev.currentTarget)));
  // initialize first swatch selected
  selectSwatch(document.querySelector('.swatch'));
  sizeEl.addEventListener('input', (e) => cm.setSize(parseInt(e.target.value, 10)));
  undoBtn.addEventListener('click', () => socket.emit('undo'));
  redoBtn.addEventListener('click', () => socket.emit('redo'));

  // socket events for user list and cursors
  const cursors = new Map();

  socket.on('init', (payload) => {
    usersDiv.innerText = 'Users:\n' + payload.users.map(u => `${u.id.slice(0,6)} (${u.color})`).join('\n');
    // apply if state delivered in init handled by CanvasManager
  });

  socket.on('user-joined', (u) => {
    const text = usersDiv.innerText + '\n' + `${u.id.slice(0,6)} (${u.color})`;
    usersDiv.innerText = text;
  });

  socket.on('user-left', (u) => {
    // refresh list by requesting state/users (simple approach)
    // For now, just inform
    usersDiv.innerText = usersDiv.innerText + '\n' + `${u.id.slice(0,6)} left`;
  });

  socket.on('cursor', (c) => {
    // show cursor dots
    let el = cursors.get(c.id);
    if (!el) {
      el = document.createElement('div');
      el.className = 'cursor-dot';
      el.style.background = c.color || '#f00';
      document.getElementById('main').appendChild(el);
      cursors.set(c.id, el);
    }
    el.style.left = c.x + 'px';
    el.style.top = c.y + 'px';
  });

});
