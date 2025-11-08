/* CanvasManager: handles drawing, local operations, redraws, and applying remote ops */
class CanvasManager {
  constructor(canvas, socket, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.socket = socket;
    this.devicePixelRatio = window.devicePixelRatio || 1;
    this.tool = 'brush';
    this.color = '#000';
    this.size = 4;

    this.operations = []; // applied operations (from server)

    this._resize();
    window.addEventListener('resize', () => this._resize());

    // pointer state
    this.isDrawing = false;
    this.currentPoints = [];

    this._setupInput();
    this._setupSocket();
  }

  _resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.floor(rect.width * this.devicePixelRatio);
    this.canvas.height = Math.floor(rect.height * this.devicePixelRatio);
    this.ctx.scale(this.devicePixelRatio, this.devicePixelRatio);
    this.redraw();
  }

  setTool(t) { this.tool = t; }
  setColor(c) { this.color = c; }
  setSize(s) { this.size = s; }

  _setupInput() {
    const toCanvas = (e) => {
      const r = this.canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left), y: (e.clientY - r.top) };
    };

    this.canvas.addEventListener('pointerdown', (e) => {
      this.isDrawing = true;
      this.currentPoints = [];
      const p = toCanvas(e);
      this.currentPoints.push(p);
      // start operation
      this.socket.emit('stroke:points', { begin: true, point: p, tool: this.tool, color: this.color, width: this.size });
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const p = toCanvas(e);
      // broadcast cursor (include current selected color for nicer indicators)
      this.socket.emit('cursor', { x: p.x, y: p.y, color: this.color });
      if (!this.isDrawing) return;
      this.currentPoints.push(p);
      // send points in small batches
      if (this.currentPoints.length % 3 === 0) {
        this.socket.emit('stroke:points', { points: this.currentPoints.slice(-3) });
      }
      this._drawStrokePreview(this.currentPoints, { color: this.color, width: this.size, tool: this.tool });
    });

    window.addEventListener('pointerup', () => {
      if (!this.isDrawing) return;
      this.isDrawing = false;
      // finalize op (don't add to permanent operations locally yet)
      const op = {
        id: null,
        userId: null,
        type: 'stroke',
        tool: this.tool,
        color: this.tool === 'eraser' ? '#fff' : this.color,
        width: this.size,
        points: this.currentPoints.slice()
      };
      // Draw a final preview locally (temporary) and emit to server. The server will
      // broadcast the canonical op with an id ('stroke:added') which will be appended
      // to this.operations by the socket handler. This avoids duplicate ops with null id
      // on the creating client which previously caused undo to miss the stroke.
      this._drawStrokePreview(op.points, { color: op.color, width: op.width, tool: op.tool });
      this.socket.emit('stroke:new', op);
      this.currentPoints = [];
    });
  }

  _setupSocket() {
    this.socket.on('init', (payload) => {
      // apply initial server state
      this.operations = payload.state.slice();
      this.redraw();
    });

    this.socket.on('stroke:points', (payload) => {
      // transient drawing from other users; draw directly for responsiveness
      if (payload.begin) return; // ignore for now
      if (payload.points) {
        this._drawStrokePreview(payload.points, { color: payload.color || '#000', width: payload.width || 3 });
      }
    });

    this.socket.on('stroke:added', (op) => {
      this.operations.push(op);
      this.redraw();
    });

    this.socket.on('op:undo', ({ id }) => {
      // remove op by id
      this.operations = this.operations.filter(o => o.id !== id);
      this.redraw();
    });

    this.socket.on('op:redo', ({ op }) => {
      if (op) {
        this.operations.push(op);
        this.redraw();
      }
    });
  }

  _drawStrokePreview(points, opts) {
    // lightweight immediate preview without adding to permanent ops
    this.redraw();
    this._stroke(points, opts);
  }

  _stroke(points, opts) {
    if (!points || points.length === 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = opts.color || '#000';
    ctx.lineWidth = opts.width || 3;
    if (opts.tool === 'eraser') ctx.globalCompositeOperation = 'destination-out';

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length - 1; i++) {
      const midX = (points[i].x + points[i + 1].x) / 2;
      const midY = (points[i].y + points[i + 1].y) / 2;
      ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
    }
    if (points.length >= 2) {
      const last = points[points.length - 1];
      ctx.lineTo(last.x, last.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  redraw() {
    // clear canvas and replay operations
    const ctx = this.ctx;
    const w = this.canvas.width / this.devicePixelRatio;
    const h = this.canvas.height / this.devicePixelRatio;
    ctx.clearRect(0, 0, w, h);
    for (const op of this.operations) {
      if (op.type === 'stroke') {
        this._stroke(op.points, { color: op.color, width: op.width, tool: op.tool });
      }
    }
  }
}

window.CanvasManager = CanvasManager;
