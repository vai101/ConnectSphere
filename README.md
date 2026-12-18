# ConnectSphere

ConnectSphere is a social networking app built with Next.js, Express, MongoDB, and Socket.IO. It includes a post feed, user profiles, following, image posts, comments, likes, direct messaging, unread-message badges, and one-to-one video calls.

## Requirements

- Node.js 18.17 or later
- MongoDB connection string (MongoDB Atlas works)

## Run locally

### 1. Configure the API

From the repository root, copy the example file and set your MongoDB URI and a private JWT secret:

```powershell
Copy-Item server/.env.example server/.env
```

Set these values in `server/.env`:

| Variable | Purpose |
| --- | --- |
| `PORT` | API port; defaults to `5000` |
| `CLIENT_ORIGIN` | Frontend origin allowed by CORS; local default is `http://localhost:3000` |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign login tokens |
| `DNS_SERVERS` | Optional DNS resolver list, comma separated; local example uses `1.1.1.1` |

Start the API in a terminal:

```powershell
cd server
npm ci
npm start
```

The API listens on `http://localhost:5000`. It waits for a successful MongoDB connection before starting.

### 2. Configure and run the frontend

In a second terminal:

```powershell
Copy-Item client/.env.example client/.env.local
cd client
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`NEXT_PUBLIC_API_URL` in `client/.env.local` points to the API. Its local default is `http://localhost:5000/api`.

## Main features

- **Accounts:** sign up and log in with hashed passwords and JWT authentication.
- **Feed:** create text or image posts, like posts, and comment.
- **Profiles:** update a bio and profile or cover photo; follow and unfollow people.
- **Messages:** direct messages update in real time. Unread counts appear on the Messages tab and clear when a conversation is read.
- **Video calls:** start a private one-to-one video call from a conversation. Calls support accept, decline, mute, camera toggle, and hang up.

## Video call notes

Allow camera and microphone access in the browser. For testing two-way video, use two devices or two separate cameras. Some computers cannot open one webcam in two browsers at the same time. Calls use WebRTC with a public STUN server; some networks require a TURN relay.

## Deploy

See [DEPLOYMENT.md](DEPLOYMENT.md) for the Vercel frontend and Render API setup. The API uses WebSockets for messaging and call signaling.

Uploaded images are stored in `server/uploads` and are ignored by Git. That local disk storage may not persist through hosting restarts or redeploys; use durable object storage before relying on uploads in production.

## Repository layout

```text
client/   Next.js frontend
server/   Express API, Socket.IO, MongoDB models, and uploads
render.yaml   Render API service blueprint
```

Keep `server/.env` and `client/.env.local` private. They are ignored by Git; only the example files belong in the repository.
