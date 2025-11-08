// Simple drawing state manager (per-room capable)
class DrawingState {
  constructor() {
    // operations: array of {id, userId, type:'stroke', tool, color, width, points}
    this.operations = [];
    this.redoStack = [];
  }

  addOperation(op) {
    this.operations.push(op);
    // adding a new operation clears redo
    this.redoStack = [];
  }

  undo() {
    if (this.operations.length === 0) return null;
    const op = this.operations.pop();
    this.redoStack.push(op);
    return op;
  }

  redo() {
    if (this.redoStack.length === 0) return null;
    const op = this.redoStack.pop();
    this.operations.push(op);
    return op;
  }

  getState() {
    return this.operations.slice();
  }

  reset() {
    this.operations = [];
    this.redoStack = [];
  }
}

module.exports = {
  create: () => new DrawingState()
};
