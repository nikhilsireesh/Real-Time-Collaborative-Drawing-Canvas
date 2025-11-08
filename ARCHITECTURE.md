# Architecture Overview

## Data Flow
- Client pointer events -> local preview and emit 'stroke:points' (batched)
- On pointer up, client emits 'stroke:new' with full operation (points, color, width, tool)
- Server assigns an id, stores op in its operation stack and broadcasts 'stroke:added'
- Clients receive 'stroke:added' and append operation to local operations and redraw

## WebSocket Protocol (events)
- init: server -> client, sends userId, color, current state, current users
- stroke:points: client -> server -> broadcast for transient preview
- stroke:new: client -> server to create a permanent op
- stroke:added: server -> clients when new op is added
- cursor: client -> server -> broadcast cursor positions
- undo: client -> server (request)
- op:undo: server -> clients (op id removed)
- redo / op:redo: similar

## Undo/Redo Strategy
- Server keeps an ordered operations array and a redoStack.
- undo: pop last operation from operations -> push to redoStack and broadcast op:undo with id.
- redo: pop from redoStack and push back to operations and broadcast op:redo.

This implements a global linear history. It's simple and consistent (everyone observes the same sequence). It doesn't implement selective per-user undo (which requires operation transforms or tombstones).

## Performance Decisions
- Batch transient pointer events (clients emit small batches every few pointer moves) to reduce network chatter.
- Clients use quadratic curves to smooth strokes and preview while drawing.
- Redraws are full-playback of operations; for moderate operation counts this is fine. For large histories consider chunking, snapshotting, or an on-server raster cached image.

## Conflict Resolution
- Strokes are additive; eraser is implemented using 'destination-out' drawing on clients for visuals.
- Undo removes operations globally. This avoids inconsistent branching but can be surprising if users expect per-user undos.
