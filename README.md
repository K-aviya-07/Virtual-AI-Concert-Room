<div align="center">

![Virtual AI Concert Room](https://capsule-render.vercel.app/api?type=waving&color=0:141e30,45:6a11cb,100:2575fc&height=220&section=header&text=Virtual%20AI%20Concert%20Room&fontSize=42&fontColor=ffffff&fontAlignY=36&desc=Step%20into%20a%20shared%20virtual%20music%20experience&descAlignY=58&descSize=16)

### Your own virtual stage. Shared in real time.

A web-based concert experience featuring 3D avatars, shared rooms, synchronized playback, and media uploads.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/3D-Three.js-black?logo=threedotjs)
![Node](https://img.shields.io/badge/Backend-Node.js-339933?logo=nodedotjs&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Realtime-Socket.IO-010101?logo=socketdotio)

</div>

---

## 🎤 Experience overview

- **3D avatars** — enter the concert space with an avatar experience.
- **Shared rooms** — join a room-based concert environment.
- **Synchronized playback** — coordinate playback state between connected participants.
- **Media uploads** — upload media through the backend.
- **Real-time communication** — Socket.IO connects the client and server.

## 🧭 Architecture

```mermaid
flowchart LR
 U[Audience] --> C[React + Vite client]
 C <-->|Socket.IO| S[Express server]
 C --> T[Three.js 3D scene]
 C --> M[Media upload requests]
 S --> R[Room and playback events]
 S --> F[Uploaded media storage]
```

## 🗂️ Project structure

```text
.
├── client/    # React + Vite frontend
└── server/    # Express + Socket.IO backend
```

## 🧰 Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite |
| 3D experience | Three.js, React Three Fiber, Drei |
| Playback integration | React YouTube |
| Real-time client | Socket.IO Client |
| Backend | Node.js, Express |
| Real-time server | Socket.IO |
| Uploads and requests | Multer, Axios |

## 🚀 Run locally

### 1. Start the backend

```bash
cd server
npm install
npm start
```

The backend defaults to `http://localhost:5000`.

### 2. Start the frontend

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Set `VITE_SERVER_URL` in the client environment to the backend URL when it differs from the default.

## ☁️ Deployment

- Deploy `server/` as a Node.js service with install command `npm install` and start command `npm start`.
- Deploy `client/` to Vercel with build command `npm run build` and output directory `dist`.
- Configure the frontend's `VITE_SERVER_URL` with the public backend URL.
- Configure CORS and persistent storage appropriate to the production hosting environment.

## ⚙️ Production notes

Room state is currently held in server memory, and uploaded media is stored on the server filesystem. For multi-instance production deployments, use shared persistent room coordination and durable media storage. Do not treat in-memory state or local filesystem uploads as durable across restarts or instances.

## 👩‍💻 Author

**Kaviya Dharshini C**

<div align="center">Turn the volume up and enjoy the show 🎶</div>
