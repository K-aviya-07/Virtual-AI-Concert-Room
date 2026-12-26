<div align="center">

<img src="docs/images/app-icon.svg" width="104" alt="Virtual AI Concert Room app icon" />

# Virtual AI Concert Room

### Step into the show. Create your avatar. Share the moment.

A browser-based virtual concert experience where people can create a 3D avatar, host or join a room, enjoy shared playback and interact with the crowd.

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/3D-Three.js-black?logo=threedotjs)
![Node](https://img.shields.io/badge/Backend-Node.js-339933?logo=nodedotjs&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Realtime-Socket.IO-010101?logo=socketdotio)

</div>

![Virtual AI Concert Room feature showcase — designed illustration, not a live application screenshot](docs/images/readme-showcase.svg)

<p align="center"><sub>Concert-room illustration based on the client and server features in this repository.</sub></p>

---

## 🎤 The concert experience

| Feature | Experience |
| --- | --- |
| **3D avatar creator** | Create a Bitmoji-style avatar for your concert identity. |
| **Shared rooms** | Host a room or join friends using a room ID. |
| **3D concert stage** | Experience a virtual stage with selectable environments. |
| **Synchronized playback** | Share media playback state with people in the same room. |
| **Media search & upload** | Search YouTube videos or upload media through the backend. |
| **Live reactions & light sticks** | Send reactions and wave colorful virtual light sticks. |
| **Song requests & voting** | Request tracks and vote on the crowd's requests. |
| **Live chat** | Send messages to other people in the room. |
| **Concert scheduling** | Create a future event for the room. |
| **Fan profile** | Track local concert, reaction and request activity. |

## 🧭 How it works

1. Enter a stage name and create or choose an avatar.
2. Host a new concert room or join with a room ID.
3. Select a track or upload media.
4. Enjoy the 3D stage with other room participants.
5. React, chat, wave light sticks and vote on song requests.

## 🏗️ Architecture

```text
Browser
  └── React + Vite client
        ├── Three.js / React Three Fiber stage
        ├── Socket.IO client
        └── Media search and upload UI
                 │
                 ▼
          Node.js + Express server
                 ├── Socket.IO room events
                 ├── YouTube search endpoints
                 └── Uploaded media files
```

## 🧰 Technology

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite |
| 3D experience | Three.js, React Three Fiber, Drei |
| Playback integration | React YouTube |
| Real-time client | Socket.IO Client |
| Backend | Node.js, Express |
| Real-time server | Socket.IO |
| Uploads and requests | Multer, Axios, yt-search |

## 🚀 Run locally

### 1. Start the backend

```bash
cd server
npm install
npm start
```

The server defaults to `http://localhost:5000`.

### 2. Start the frontend

Open a second terminal:

```bash
cd client
npm install
npm run dev
```

If your backend is hosted at a different address, set `VITE_SERVER_URL` in the client environment to that server URL before starting/building the client.

## ☁️ Deployment

- Deploy `server/` as a Node.js service with install command `npm install` and start command `npm start`.
- Deploy `client/` to Vercel with build command `npm run build` and output directory `dist`.
- Set the frontend's `VITE_SERVER_URL` to the public backend URL.
- Configure CORS and persistent storage for the production hosting environment.

## ⚙️ Production considerations

Room state is currently held in server memory, and uploaded media is stored on the server filesystem. This is suitable for a simple single-instance setup, but state and uploads are not durable across restarts or shared automatically across multiple server instances. A production multi-instance deployment should use shared room coordination and durable media storage.

## 📁 Project structure

```text
.
├── client/
│   └── src/
│       ├── components/
│       │   ├── AvatarCreatorModal.jsx
│       │   ├── ConcertFeatures.jsx
│       │   └── ConcertStage3D.jsx
│       └── App.jsx
├── server/
│   └── index.js
├── docs/images/
│   ├── app-icon.svg
│   └── readme-showcase.svg
└── README.md
```

## 👩‍💻 Author

**Kaviya Dharshini C**

<div align="center">Turn the volume up and enjoy the show 🎶</div>
