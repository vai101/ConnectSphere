# Deploy ConnectSphere for video-call testing

This setup hosts the Next.js client on Vercel and the Express/Socket.IO API on Render. MongoDB stays on the existing MongoDB Atlas cluster.

## 1. Push the deployment setup to GitHub

Commit and push this repository, including `render.yaml`, to the GitHub repository connected to your hosting accounts. Never add `server/.env` or `client/.env.local`; both are ignored by Git.

## 2. Create the API service on Render

1. In Render, create a Blueprint from the repository and select the root `render.yaml`.
2. Enter the existing MongoDB connection string for `MONGO_URI` when prompted. Render generates `JWT_SECRET` automatically.
3. Set `CLIENT_ORIGIN` temporarily to `http://localhost:3000` so the Blueprint can create the service. Replace it with the Vercel site origin after step 3.
4. Wait for the API deploy to finish. Its URL will look like `https://connectsphere-api.onrender.com`.

The API accepts WebSocket connections for messaging and call signaling. Render's free services may spin down after inactivity; the first request can take a little longer while the service wakes.

## 3. Deploy the client on Vercel

1. Import the same GitHub repository in Vercel.
2. Set **Root Directory** to `client`.
3. Add this environment variable for Production (and Preview if desired):

   - `NEXT_PUBLIC_API_URL` = `https://connectsphere-api.onrender.com/api` (use the actual Render service URL)

4. Deploy. Vercel will provide a site URL such as `https://connectsphere.vercel.app`.

## 4. Finish API configuration

In Render's API service environment settings, change `CLIENT_ORIGIN` to the exact Vercel origin, for example `https://connectsphere.vercel.app` (no trailing slash), then redeploy the API.

If MongoDB Atlas only allows your home IP, the hosted API may be unable to connect. Allow the API's outbound IPs in Atlas if your plan exposes stable addresses. For a short test only, Atlas can allow connections from anywhere, but restore a restricted allowlist afterward.

## 5. Test a call

Open the Vercel URL in two different devices or computers, sign into separate accounts, open **Messages**, and start a video call. Allow camera and microphone access. The current WebRTC setup uses STUN only; some networks require a TURN service for calls to connect.

Uploaded photos currently use the API server's local disk. They may disappear after a Render restart or redeploy; this does not affect video calls.
