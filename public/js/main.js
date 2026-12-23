import { $, copyToClipboard, formatBytes, parseShareCode, setStatus } from "./utils.js";
import { Header } from "./components/Header.js";
import { SenderCard } from "./components/SenderCard.js";
import { ReceiverCard } from "./components/ReceiverCard.js";
import { NoticeFooter } from "./components/NoticeFooter.js";
import { createPeerSession } from "./webrtc.js";

// Mount modular UI components
$("app").innerHTML = `
  <main class="max-w-[1120px] mx-auto px-4 sm:px-6 pt-7 pb-12">
    ${Header()}
    <div class="grid grid-cols-1 md:grid-cols-2 gap-5 items-start my-5">
      ${SenderCard()}
      ${ReceiverCard()}
    </div>
    ${NoticeFooter()}
  </main>
`;

const socket = io();
let selectedFile = null;
let roomCode = null;
let isSender = false;
let scanStream = null;
let scanTimer = null;

const peer = createPeerSession(
  socket,
  () => roomCode,
  () => isSender,
  () => selectedFile
);

// Socket signaling events
socket.on("signal", (data) => peer.handleSignal(data));
socket.on("peer-joined", () => peer.startOffer());
socket.on("receiver-left", () => {
  if (isSender) $("sendBtn").disabled = true;
  setStatus("senderStatus", "Receiver disconnected. They can reconnect using the same link or 6-digit code.");
});
socket.on("sender-left", () => {
  peer.onSenderLeft();
});

// Sender interactions
$("fileInput").addEventListener("change", (e) => {
  selectedFile = e.target.files[0] || null;
  $("fileLabel").textContent = selectedFile ? selectedFile.name : "Choose a file to share";
  $("fileInfo").textContent = selectedFile
    ? `${formatBytes(selectedFile.size)} · ${selectedFile.type || "Unknown file type"}`
    : "";
  $("fileInfo").classList.toggle("hidden", !selectedFile);
  $("createBtn").disabled = !selectedFile;
  $("clearSendBtn").classList.toggle("hidden", !selectedFile && !roomCode);
});

$("createBtn").onclick = () => {
  if (!selectedFile) return;
  isSender = true;
  socket.emit("create-room", {}, (result) => {
    if (!result?.ok) {
      alert("Could not create sharing session.");
      return;
    }
    roomCode = result.code;
    const url = `${location.origin}/s/${roomCode}`;

    $("shareCode").value = roomCode;
    $("shareLink").value = url;
    $("shareArea").classList.remove("hidden");
    $("createBtn").disabled = true;

    const img = document.createElement("img");
    img.alt = "QR Code";
    img.className = "w-[92px] h-[92px]";
    img.src = `/api/qr?text=${encodeURIComponent(url)}`;
    $("qr").replaceChildren(img);
  });
};

$("copyCodeBtn").onclick = () => copyToClipboard($("shareCode").value, $("copyCodeBtn"));
$("copyBtn").onclick = () => copyToClipboard($("shareLink").value, $("copyBtn"));
$("sendBtn").onclick = () => peer.sendFile();
$("stopSendBtn").onclick = () => peer.stopTransfer();

$("clearSendBtn").onclick = async () => {
  if (roomCode && isSender) socket.emit("leave-room", roomCode);
  await peer.resetPeer();
  selectedFile = null;
  if (isSender) roomCode = null;
  $("fileInput").value = "";
  $("fileLabel").textContent = "Choose a file to share";
  $("fileInfo").textContent = "";
  $("fileInfo").classList.add("hidden");
  $("shareArea").classList.add("hidden");
  $("sendSource").classList.add("hidden");
  $("stopSendBtn").classList.add("hidden");
  $("clearSendBtn").classList.add("hidden");
  $("createBtn").disabled = true;
  $("sendBtn").disabled = true;
  $("sendProgress").style.width = "0%";
  $("sendPct").textContent = "0%";
  $("sendBytes").textContent = "Ready";
  setStatus("senderStatus", "Waiting for receiver to connect…");
};

// Receiver interactions
function connectWithInput(rawValue) {
  roomCode = parseShareCode(rawValue);
  if (roomCode.length !== 6) {
    setStatus("receiverStatus", "Enter a valid sharing link or 6-digit code.");
    return;
  }
  isSender = false;
  socket.emit("join-room", roomCode, (result) => {
    if (!result?.ok) {
      setStatus("receiverStatus", result?.error || "Unable to connect.");
      return;
    }
    setStatus("receiverStatus", "Joined share. Connecting to sender…");
    $("joinBtn").disabled = true;
    $("clearReceiveBtn").classList.remove("hidden");
  });
}

$("joinBtn").onclick = () => connectWithInput($("roomInput").value);
$("roomInput").addEventListener("input", () => {
  $("clearReceiveBtn").classList.toggle("hidden", !$("roomInput").value.trim());
});
$("stopReceiveBtn").onclick = () => peer.stopTransfer();
$("clearReceiveBtn").onclick = async () => {
  stopScanner();
  if (roomCode && !isSender) socket.emit("leave-room", roomCode);
  await peer.resetPeer();
  if (!isSender) roomCode = null;
  $("roomInput").value = "";
  $("joinBtn").disabled = false;
  $("clearReceiveBtn").classList.add("hidden");
  $("receiveInfo").classList.add("hidden");
  $("receiveDest").classList.add("hidden");
  $("stopReceiveBtn").classList.add("hidden");
  $("saveBtn").classList.add("hidden");
  setStatus("receiverStatus", "Ready to connect.");
};
$("roomInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") connectWithInput($("roomInput").value);
});

// QR Camera Scanner for Receiver
function stopScanner() {
  if (scanTimer) {
    clearInterval(scanTimer);
    scanTimer = null;
  }
  if (scanStream) {
    scanStream.getTracks().forEach((t) => t.stop());
    scanStream = null;
  }
  $("qrScannerBox").classList.add("hidden");
}

$("closeScanBtn").onclick = stopScanner;

$("scanQrBtn").onclick = async () => {
  if (!("BarcodeDetector" in window)) {
    setStatus(
      "receiverStatus",
      "In-browser QR scanning requires Chrome/Edge. You can scan with your phone camera or paste the 6-digit code."
    );
    return;
  }
  try {
    scanStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
    });
    const video = $("qrVideo");
    video.srcObject = scanStream;
    await video.play();
    $("qrScannerBox").classList.remove("hidden");
    $("qrScanHint").textContent = "Point camera at sender's QR code…";

    const detector = new BarcodeDetector({ formats: ["qr_code"] });
    scanTimer = setInterval(async () => {
      try {
        const codes = await detector.detect(video);
        if (codes.length > 0) {
          const detected = codes[0].rawValue;
          const parsed = parseShareCode(detected);
          if (parsed.length === 6) {
            stopScanner();
            $("roomInput").value = parsed;
            connectWithInput(parsed);
          }
        }
      } catch {
        // Ignore single-frame detection errors
      }
    }, 300);
  } catch (err) {
    setStatus("receiverStatus", "Camera access unavailable: " + err.message);
  }
};

// Auto-fill if opened via /s/<6-digit-code>
const pathMatch = location.pathname.match(/^\/s\/(\d{6})$/);
if (pathMatch) {
  $("roomInput").value = pathMatch[1];
  $("receiverCard").scrollIntoView({ behavior: "smooth", block: "center" });
  setStatus("receiverStatus", "Share link detected. Tap Connect to join.");
}
