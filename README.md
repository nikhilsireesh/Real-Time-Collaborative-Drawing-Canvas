# Collaborative Canvas

This is a minimal real-time collaborative drawing canvas built with vanilla JavaScript and Node.js + Socket.io.

Quick start

1. Install dependencies

   npm install

2. Start the server

   npm start

3. Open http://localhost:3000 in multiple browser windows to test collaboration.

What it includes
- Real-time drawing via Socket.io
- Brush and eraser tools, color and size controls
- Cursor position broadcasting
- Global undo/redo implemented on the server (undo removes the last operation globally)

Known limitations
- Global undo/redo is a simple stack-based approach (undo always removes the most recent operation across all users). This is consistent but not per-user.
- No authentication or persistent storage (in-memory state only).
- No advanced conflict resolution beyond additive strokes and stack undo.

Time spent: ~2 hours scaffolding core features and docs.

Deploying to Render
-------------------

1. Push the repository to GitHub (if you haven't already):

   git init
   git add .
   git commit -m "Initial commit - collaborative canvas"
   git remote add origin https://github.com/<your-user>/<your-repo>.git
   git branch -M main
   git push -u origin main

2. Deploy on Render (web service):

   - Sign in to https://render.com and connect your GitHub account.
   - Create a new "Web Service" and choose your `collaborative-canvas` repository and the `main` branch.
   - If you don't use the `render.yaml` file, set:
     - Build Command: `npm install`
     - Start Command: `npm start`
   - Or include the `render.yaml` file (already added) in the repo root — Render will use it to auto-configure the service.
   - Make sure the service is a Node web service and that the environment is `node`.
   - Deploy — Render will run the build and start commands and show logs.

3. Notes about WebSockets and configuration:

   - The server binds to `process.env.PORT` (this repo already does). Render provides the port automatically.
   - Socket.io will use the same origin (wss) when the client is served from the same domain; no further socket URL configuration is needed.
   - CORS for Socket.io is permissive (`origin: '*'`) in `server/server.js`. For production, restrict this to your domain(s).

4. Troubleshooting:

   - If the deploy fails, check the Render deploy logs for build/start errors.
   - If sockets do not connect, check browser console for connection errors and the Render logs for server errors.
   - On first deploy, open the Render instance URL and test using two separate browser windows to verify real-time sync.

