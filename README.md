# DirectShare — P2P File Sharing

A direct browser-to-browser file sharing app powered by **WebRTC DataChannel** and **Socket.IO**. The Node.js server only handles room codes, signaling, and QR generation—it never receives or stores your file contents.

## Features
- **Direct Peer-to-Peer Transfer:** Files stream straight from the sender's browser to the receiver's browser over DTLS-encrypted WebRTC DataChannels.
- **3 Ways to Connect:** Share using an **auto-generated 6-digit code**, a **shareable link** (`/s/<code>`), or a **QR code** (with an in-browser **Scan QR Code with Camera** option over HTTPS).
- **Side-by-Side Modular UI:** Built with Tailwind CSS and modular ES components (`public/js/components/`) for Sender and Receiver workflows.
- **Source & Save Location Visibility:** Shows **Copied from** on the sender and **Saving to / Saved to** on the receiver (supports File System Access API `showSaveFilePicker` on desktop Chromium and Blob download fallback on mobile/other browsers).
- **Full-File Verification & View:** Receiver can only access/view the file (`View File`) once 100% of the bytes are verified received.
- **Stop & Clear Controls:** Either peer can **Stop** an active transfer (immediately discarding incomplete data so partial files are inaccessible) or **Clear** the session to reset and start fresh.
- **Security & Production Ready:** Includes security headers, `trust proxy`, per-socket join rate limiting, signaling sender/receiver verification, and room expiration.

## Requirements
- Node.js 18+
- A modern browser (Chrome/Edge recommended for `showSaveFilePicker` and in-browser QR scanning)

## Run Locally
1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the server:
   ```bash
   npm start
   ```
3. Open `http://localhost:3000` in your browser.

### Connect Computer & Mobile on the Same Wi-Fi
1. Run `ipconfig` (Windows) or `ifconfig` (macOS/Linux) to find your computer's local Wi-Fi IPv4 address (e.g. `192.168.1.25`).
2. Open `http://192.168.1.25:3000` on **both** the computer and the phone (allow Node.js / port `3000` in Windows Firewall if prompted).
3. Generate the share on the computer and scan the QR code with your phone's Camera app or enter the 6-digit code on the phone.

## Deploy (Render / Railway / Fly.io)
Because the app uses persistent WebSockets (Socket.IO) and in-memory rooms, deploy on a persistent Node host such as **Render**, **Railway**, or **Fly.io** (not serverless platforms like Vercel/Netlify).

- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Health Check Path:** `/health`

### Configuration
Set your environment variables in your hosting provider's dashboard (see [.env.example](.env.example) for available keys). Never commit `.env` or any private configuration to GitHub.
