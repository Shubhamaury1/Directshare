import { $, formatBytes, formatEta, setStatus } from "./utils.js";

const CHUNK = 64 * 1024;

export function createPeerSession(socket, getRoomCode, getIsSender, getSelectedFile) {
  let pc = null;
  let channel = null;
  let receiverFile = null;
  let received = [];
  let receivedBytes = 0;
  let fileWriter = null;
  let savedFileHandle = null;
  let completedBlobUrl = null;
  let useFilePicker = false;
  let savedFileName = "";
  let writeQueue = Promise.resolve();
  let sending = false;
  let receiving = false;
  let transferComplete = false;
  let sendStartTime = 0;
  let receiveStartTime = 0;
  let signalQueue = Promise.resolve();
  let pendingCandidates = [];
  let iceServersPromise = null;

  function revokePreviewUrl() {
    if (completedBlobUrl) {
      URL.revokeObjectURL(completedBlobUrl);
      completedBlobUrl = null;
    }
    const viewBtn = $("viewFileBtn");
    if (viewBtn) {
      viewBtn.classList.add("hidden");
      viewBtn.removeAttribute("href");
    }
  }

  let iceServersCache = null;

  async function getIceServers() {
    if (iceServersCache) return iceServersCache;
    if (!iceServersPromise) {
      iceServersPromise = (async () => {
        try {
          const res = await fetch("/api/ice-servers");
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.iceServers) && data.iceServers.length > 0) {
              iceServersCache = data.iceServers;
              return iceServersCache;
            }
          }
        } catch {
          // Fallback to public STUN
        }
        return [
          { urls: "stun:stun.l.google.com:19302" },
          { urls: "stun:stun1.l.google.com:19302" },
        ];
      })();
    }
    return iceServersPromise;
  }

  // Pre-fetch ICE servers so peer creation is instant
  getIceServers();

  async function makePeer() {
    const iceServers = await getIceServers();
    pc = new RTCPeerConnection({ iceServers });

    pc.onicecandidate = (e) => {
      const code = getRoomCode();
      if (e.candidate && code) {
        socket.emit("signal", { code, data: { candidate: e.candidate } });
      }
    };

    pc.onconnectionstatechange = () => {
      const isSender = getIsSender();
      if (pc.connectionState === "connected") {
        setStatus(isSender ? "senderStatus" : "receiverStatus", "Direct connection established.");
      } else if (pc.connectionState === "disconnected") {
        setStatus(
          isSender ? "senderStatus" : "receiverStatus",
          "Connection unstable. Waiting to recover…"
        );
      } else if (["failed", "closed"].includes(pc.connectionState)) {
        if (isSender) {
          sending = false;
          $("sendBtn").disabled = true;
          $("stopSendBtn").classList.add("hidden");
        } else if (receiving && !transferComplete) {
          receiving = false;
          $("stopReceiveBtn").classList.add("hidden");
          abortReceiverFile();
        }
        setStatus(
          isSender ? "senderStatus" : "receiverStatus",
          !isSender && !transferComplete
            ? "Connection interrupted. Partial file discarded and not accessible."
            : "Connection interrupted. Reconnect to try again."
        );
      }
    };

    if (!getIsSender()) {
      pc.ondatachannel = (e) => setupChannel(e.channel);
    }
  }

  function setupChannel(ch) {
    channel = ch;
    channel.binaryType = "arraybuffer";
    channel.bufferedAmountLowThreshold = 1024 * 1024;

    channel.onopen = () => {
      if (getIsSender()) {
        const file = getSelectedFile();
        $("sendBtn").disabled = !file;
        if (file) {
          $("sendSource").textContent = `Copied from: ${file.name} (${formatBytes(file.size)}) · This device`;
          $("sendSource").classList.remove("hidden");
        }
        setStatus("senderStatus", "Receiver connected. Ready to send.");
      } else {
        setStatus("receiverStatus", "Connected. Waiting for file details…");
      }
    };

    channel.onclose = () => {
      if (!getIsSender() && receiving && !transferComplete) {
        receiving = false;
        $("stopReceiveBtn").classList.add("hidden");
        abortReceiverFile();
        setStatus("receiverStatus", "Transfer interrupted. Partial file discarded and not accessible.");
      }
    };

    channel.onmessage = async (e) => {
      if (typeof e.data === "string") {
        const msg = JSON.parse(e.data);
        if (msg.type === "meta") {
          receiving = true;
          transferComplete = false;
          revokePreviewUrl();
          receiverFile = { name: msg.name, size: msg.size, mime: msg.mime };
          savedFileName = receiverFile.name;
          $("receiveName").textContent = receiverFile.name;
          $("receiveSize").textContent = formatBytes(receiverFile.size);
          $("receiveInfo").classList.remove("hidden");
          $("stopReceiveBtn").classList.remove("hidden");
          received = [];
          receivedBytes = 0;
          receiveStartTime = Date.now();
          fileWriter = null;
          savedFileHandle = null;
          writeQueue = Promise.resolve();

          useFilePicker = "showSaveFilePicker" in window;
          $("saveBtn").classList.toggle("hidden", !useFilePicker);
          $("saveBtn").textContent = "Choose save location";
          $("saveBtn").disabled = false;
          $("receiveDest").textContent = useFilePicker
            ? `Save to: Choose a folder/file name (suggested: ${receiverFile.name})`
            : `Saving to: Browser Downloads / ${receiverFile.name}`;
          $("receiveDest").classList.remove("hidden");
          setStatus(
            "receiverStatus",
            useFilePicker
              ? "Choose a save location, then wait for transfer."
              : "Receiving data. Keep this tab open until complete."
          );

          if (useFilePicker) {
            $("saveBtn").onclick = async () => {
              try {
                const handle = await window.showSaveFilePicker({
                  suggestedName: receiverFile.name,
                });
                const writer = await handle.createWritable();
                savedFileHandle = handle;
                savedFileName = handle.name || receiverFile.name;
                $("saveBtn").textContent = "Save location selected";
                $("saveBtn").disabled = true;
                $("receiveDest").textContent = `Saving to: ${savedFileName} (chosen location)`;
                writeQueue = writeQueue.then(async () => {
                  for (const chunk of received) await writer.write(chunk);
                  received = [];
                  fileWriter = writer;
                });
                await writeQueue;
              } catch (err) {
                if (err.name !== "AbortError") {
                  setStatus("receiverStatus", "Could not open save location: " + err.message);
                }
              }
            };
          }
        } else if (msg.type === "end") {
          receiving = false;
          $("stopReceiveBtn").classList.add("hidden");
          await writeQueue;
          if (!receiverFile || receivedBytes !== receiverFile.size) {
            await abortReceiverFile();
            setStatus("receiverStatus", "Incomplete transfer discarded. File is not accessible.");
            return;
          }
          transferComplete = true;
          if (fileWriter) {
            await fileWriter.close();
            fileWriter = null;
            if (savedFileHandle) {
              try {
                const file = await savedFileHandle.getFile();
                completedBlobUrl = URL.createObjectURL(file);
              } catch {
                // Ignore if browser restricts re-reading handle
              }
            }
          } else {
            const blob = new Blob(received, {
              type: receiverFile?.mime || "application/octet-stream",
            });
            completedBlobUrl = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = completedBlobUrl;
            a.download = receiverFile?.name || "download";
            a.click();
            received = [];
          }
          if (completedBlobUrl) {
            $("viewFileBtn").href = completedBlobUrl;
            $("viewFileBtn").classList.remove("hidden");
          }
          $("receiveDest").textContent = `Saved to: ${savedFileName}${
            useFilePicker ? " (chosen location)" : " (Browser Downloads)"
          }`;
          setStatus("receiverStatus", `Transfer complete. Saved as ${savedFileName}.`);
        } else if (msg.type === "cancel") {
          if (getIsSender()) {
            sending = false;
            $("stopSendBtn").classList.add("hidden");
            $("sendBtn").disabled = channel?.readyState !== "open";
            setStatus("senderStatus", "Transfer stopped by receiver.");
          } else {
            receiving = false;
            $("stopReceiveBtn").classList.add("hidden");
            await abortReceiverFile();
            setStatus("receiverStatus", "Transfer stopped by sender. Partial file discarded.");
          }
        }
        return;
      }

      if (!receiving) return;
      const chunk = e.data;
      receivedBytes += chunk.byteLength;
      const pct = receiverFile ? Math.min(100, (receivedBytes / receiverFile.size) * 100) : 0;
      const eta = formatEta(receivedBytes, receiverFile?.size || 0, receiveStartTime);
      $("receiveProgress").style.width = `${pct}%`;
      $("receivePct").textContent = eta ? `${pct.toFixed(1)}% · ${eta}` : `${pct.toFixed(1)}%`;
      $("receiveBytes").textContent = `${formatBytes(receivedBytes)} / ${formatBytes(
        receiverFile?.size || 0
      )}`;
      writeQueue = writeQueue.then(() =>
        fileWriter ? fileWriter.write(chunk) : received.push(chunk)
      );
    };
  }

  function handleSignal(data) {
    signalQueue = signalQueue.then(async () => {
      try {
        if (!pc) await makePeer();
        if (data.description) {
          await pc.setRemoteDescription(data.description);
          for (const candidate of pendingCandidates) {
            await pc.addIceCandidate(candidate);
          }
          pendingCandidates = [];
          if (data.description.type === "offer") {
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            socket.emit("signal", {
              code: getRoomCode(),
              data: { description: pc.localDescription },
            });
          }
        } else if (data.candidate) {
          if (pc.remoteDescription) {
            await pc.addIceCandidate(data.candidate);
          } else {
            pendingCandidates.push(data.candidate);
          }
        }
      } catch (err) {
        setStatus(
          getIsSender() ? "senderStatus" : "receiverStatus",
          "Connection error: " + err.message
        );
      }
    });
    return signalQueue;
  }

  async function startOffer() {
    if (!getIsSender()) return;
    await makePeer();
    channel = pc.createDataChannel("file", { ordered: true });
    setupChannel(channel);
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit("signal", {
        code: getRoomCode(),
        data: { description: pc.localDescription },
      });
      setStatus("senderStatus", "Receiver found. Establishing direct connection…");
    } catch (e) {
      setStatus("senderStatus", e.message);
    }
  }

  async function sendFile() {
    const file = getSelectedFile();
    if (!file || !channel || channel.readyState !== "open") return;
    sending = true;
    sendStartTime = Date.now();
    let sendOffset = 0;
    $("sendBtn").disabled = true;
    $("stopSendBtn").classList.remove("hidden");
    channel.send(
      JSON.stringify({
        type: "meta",
        name: file.name,
        size: file.size,
        mime: file.type,
      })
    );
    setStatus("senderStatus", "Sending directly to receiver…");

    try {
      while (sendOffset < file.size && sending && channel.readyState === "open") {
        if (channel.bufferedAmount > 4 * 1024 * 1024) {
          await new Promise((resolve) => {
            channel.addEventListener("bufferedamountlow", resolve, { once: true });
          });
        }
        const chunk = await file.slice(sendOffset, sendOffset + CHUNK).arrayBuffer();
        channel.send(chunk);
        sendOffset += chunk.byteLength;
        const pct = (sendOffset / file.size) * 100;
        const eta = formatEta(sendOffset, file.size, sendStartTime);
        $("sendProgress").style.width = `${pct}%`;
        $("sendPct").textContent = eta ? `${pct.toFixed(1)}% · ${eta}` : `${pct.toFixed(1)}%`;
        $("sendBytes").textContent = `${formatBytes(sendOffset)} / ${formatBytes(file.size)}`;
      }
      if (sendOffset >= file.size && sending) {
        channel.send(JSON.stringify({ type: "end" }));
        setStatus(
          "senderStatus",
          "Transfer sent. Keep this page open until receiver confirms saving."
        );
      }
    } catch (e) {
      setStatus("senderStatus", "Transfer error: " + e.message);
    }
    sending = false;
    $("stopSendBtn").classList.add("hidden");
    $("sendBtn").disabled = channel?.readyState !== "open";
  }

  async function abortReceiverFile() {
    transferComplete = false;
    revokePreviewUrl();
    received = [];
    receivedBytes = 0;
    await writeQueue;
    if (fileWriter) {
      try {
        await fileWriter.abort();
      } catch {
        // Ignore abort errors
      }
      fileWriter = null;
    }
    savedFileHandle = null;
    $("receiveProgress").style.width = "0%";
    $("receivePct").textContent = "0%";
    $("receiveBytes").textContent = "Discarded";
  }

  async function stopTransfer() {
    if (getIsSender()) {
      sending = false;
      $("stopSendBtn").classList.add("hidden");
      $("sendBtn").disabled = channel?.readyState !== "open";
      if (channel && channel.readyState === "open") {
        channel.send(JSON.stringify({ type: "cancel" }));
      }
      $("sendProgress").style.width = "0%";
      $("sendPct").textContent = "0%";
      $("sendBytes").textContent = "Stopped";
      setStatus("senderStatus", "Transfer stopped.");
    } else {
      receiving = false;
      $("stopReceiveBtn").classList.add("hidden");
      if (channel && channel.readyState === "open") {
        channel.send(JSON.stringify({ type: "cancel" }));
      }
      await abortReceiverFile();
      setStatus("receiverStatus", "Transfer stopped.");
    }
  }

  async function resetPeer() {
    sending = false;
    receiving = false;
    pendingCandidates = [];
    signalQueue = Promise.resolve();
    if (channel) {
      try {
        channel.close();
      } catch {
        // Ignore close errors
      }
      channel = null;
    }
    if (pc) {
      try {
        pc.close();
      } catch {
        // Ignore close errors
      }
      pc = null;
    }
    await abortReceiverFile();
  }

  async function onSenderLeft() {
    if (receiving && !transferComplete) {
      receiving = false;
      $("stopReceiveBtn").classList.add("hidden");
      await abortReceiverFile();
      setStatus("receiverStatus", "Sender went offline. Partial file discarded and not accessible.");
    } else if (!transferComplete) {
      setStatus("receiverStatus", "Sender went offline. The file is no longer available.");
    }
  }

  return { handleSignal, startOffer, sendFile, stopTransfer, resetPeer, onSenderLeft };
}
