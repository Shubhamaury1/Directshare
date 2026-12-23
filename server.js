const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const QRCode = require("qrcode");

// Load local .env file if present without overriding host environment variables
const envPath = path.join(__dirname, ".env");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (match && !(match[1] in process.env)) {
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, "");
    }
  }
}

const PORT = Number(process.env.PORT) || 3000;
const ROOM_TTL_MS = Number(process.env.ROOM_TTL_MS) || 30 * 60 * 1000;
const MAX_ROOMS = Number(process.env.MAX_ROOMS) || 10000;
const CORS_ORIGIN = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean)
  : undefined;

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

// Basic security headers for all responses
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Permissions-Policy", "camera=(self), microphone=(), geolocation=()");
  next();
});

const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 1e6,
  ...(CORS_ORIGIN ? { cors: { origin: CORS_ORIGIN, methods: ["GET", "POST"] } } : {}),
});

const rooms = new Map();

// Clean up expired rooms periodically
setInterval(() => {
  const now = Date.now();
  for (const [code, room] of rooms) {
    if (now - room.createdAt > ROOM_TTL_MS) {
      io.to(code).emit("sender-left");
      rooms.delete(code);
    }
  }
}, 60 * 1000).unref();

app.use(express.static(path.join(__dirname, "public")));
app.get("/s/:code", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.get("/api/qr", async (req, res) => {
  const text = String(req.query.text || "").trim();
  if (!text || text.length > 300) {
    return res.status(400).send("Invalid QR text");
  }
  try {
    const svg = await QRCode.toString(text, { type: "svg", margin: 1, width: 176 });
    res.type("image/svg+xml").send(svg);
  } catch {
    res.status(500).send("QR error");
  }
});

app.get("/api/ice-servers", (_req, res) => {
  const iceServers = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ];
  if (process.env.TURN_URLS) {
    const turn = {
      urls: process.env.TURN_URLS.split(",").map((u) => u.trim()).filter(Boolean),
    };
    if (process.env.TURN_SECRET) {
      const ttl = Number(process.env.TURN_TTL_SECONDS) || 3600;
      const unixExpiry = Math.floor(Date.now() / 1000) + ttl;
      const username = `${unixExpiry}:directshare`;
      const credential = crypto
        .createHmac("sha1", process.env.TURN_SECRET)
        .update(username)
        .digest("base64");
      turn.username = username;
      turn.credential = credential;
    } else {
      if (process.env.TURN_USERNAME) turn.username = process.env.TURN_USERNAME;
      if (process.env.TURN_CREDENTIAL) turn.credential = process.env.TURN_CREDENTIAL;
    }
    if (turn.urls.length > 0) iceServers.push(turn);
  }
  res.json({ iceServers });
});

app.get("/health", (_req, res) => res.json({ ok: true, service: "DirectShare signaling" }));

function generateRoomCode() {
  for (let i = 0; i < 20; i++) {
    const code = String(crypto.randomInt(100000, 1000000));
    if (!rooms.has(code)) return code;
  }
  return null;
}

io.on("connection", (socket) => {
  let failedJoins = 0;
  let joinWindowStart = Date.now();

  socket.on("create-room", (_data, callback) => {
    if (rooms.size >= MAX_ROOMS) {
      callback?.({ ok: false, error: "Server busy. Try again shortly." });
      return;
    }
    const code = generateRoomCode();
    if (!code) {
      callback?.({ ok: false, error: "Unable to allocate share code." });
      return;
    }
    rooms.set(code, { sender: socket.id, receiver: null, createdAt: Date.now() });
    socket.join(code);
    callback?.({ ok: true, code });
  });

  socket.on("join-room", (rawCode, callback) => {
    const now = Date.now();
    if (now - joinWindowStart > 60 * 1000) {
      failedJoins = 0;
      joinWindowStart = now;
    }
    if (failedJoins >= 10) {
      callback?.({ ok: false, error: "Too many attempts. Please wait a minute." });
      return;
    }

    const code = String(rawCode || "").replace(/\D/g, "").slice(-6);
    const room = rooms.get(code);
    if (!room || !io.sockets.sockets.get(room.sender)) {
      failedJoins++;
      callback?.({ ok: false, error: "This share is unavailable. Ask the sender to create a new link." });
      return;
    }
    if (room.receiver && io.sockets.sockets.get(room.receiver)) {
      callback?.({ ok: false, error: "A receiver is already connected to this share." });
      return;
    }
    room.receiver = socket.id;
    socket.join(code);
    io.to(room.sender).emit("peer-joined");
    callback?.({ ok: true });
  });

  socket.on("signal", (payload) => {
    if (!payload || typeof payload !== "object") return;
    const code = String(payload.code || "").replace(/\D/g, "").slice(-6);
    const room = rooms.get(code);
    if (!room) return;
    if (socket.id !== room.sender && socket.id !== room.receiver) return;
    const target = socket.id === room.sender ? room.receiver : room.sender;
    if (target) io.to(target).emit("signal", payload.data);
  });

  socket.on("leave-room", (rawCode) => {
    const code = String(rawCode || "").replace(/\D/g, "").slice(-6);
    const room = rooms.get(code);
    if (!room) return;
    if (room.sender === socket.id) {
      io.to(code).emit("sender-left");
      rooms.delete(code);
    } else if (room.receiver === socket.id) {
      room.receiver = null;
      socket.leave(code);
      io.to(room.sender).emit("receiver-left");
    }
  });

  socket.on("disconnect", () => {
    for (const [code, room] of rooms) {
      if (room.sender === socket.id) {
        io.to(code).emit("sender-left");
        rooms.delete(code);
      } else if (room.receiver === socket.id) {
        room.receiver = null;
        io.to(room.sender).emit("receiver-left");
      }
    }
  });
});

server.listen(PORT, () => console.log(`DirectShare running on http://localhost:${PORT}`));

function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);


function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);