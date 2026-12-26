# Virtual AI Concert Room 🎶

A real-time virtual concert experience with 3D avatars, shared rooms, synchronized playback, media uploads, and lyrics.

## Project structure
- `client/` — React + Vite frontend
- `server/` — Express + Socket.IO backend

## Run locally

### Backend
```bash
cd server
npm install
npm start
```

### Frontend
```bash
cd client
npm install
npm run dev
```

Set `VITE_SERVER_URL` in the frontend environment to the backend URL. The backend defaults to `http://localhost:5000`.

## Deployment
Deploy `server/` as a Node service (install: `npm install`, start: `npm start`). Deploy `client/` to Vercel (build: `npm run build`, output: `dist`) and configure `VITE_SERVER_URL` with the deployed backend URL.

## Production considerations
Room state is currently held in server memory, and uploaded media is stored on the server filesystem. Use shared persistent storage for multi-instance deployments and durable uploads.
