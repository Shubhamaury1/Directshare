export function SenderCard() {
  return `
    <section class="bg-[#121d30] border border-[#26364e] rounded-[20px] p-5 sm:p-6 shadow-[0_18px_50px_rgba(0,0,0,0.15)]" id="senderCard">
      <div class="flex items-center justify-between mb-5">
        <div>
          <div class="text-[10px] tracking-[1.5px] text-[#9ba9bd] font-extrabold">01 / SENDER</div>
          <h2 class="text-[23px] font-bold my-1">Share a file</h2>
        </div>
        <span class="hidden sm:inline-block text-[10px] text-[#a9f0d0] bg-[#123b35] px-2.5 py-1.5 rounded-full">Your device is the source</span>
      </div>

      <label class="min-h-[150px] border border-dashed border-[#536783] hover:border-[#9b8aff] rounded-[15px] flex flex-col items-center justify-center gap-2 cursor-pointer bg-[#0d1727] px-4 text-center transition-colors" for="fileInput" id="dropZone">
        <span class="text-[27px] text-[#a99aff]">＋</span>
        <strong id="fileLabel" class="font-semibold break-all">Choose a file to share</strong>
        <small class="text-[#94a4ba]">File stays on this device · No cloud upload</small>
        <input id="fileInput" type="file" class="hidden">
      </label>

      <div id="fileInfo" class="hidden text-[13px] text-[#94a4ba] py-3 px-0.5"></div>

      <div class="flex gap-2 mt-4">
        <button id="createBtn" class="flex-1 border-0 rounded-[11px] py-3 px-4 font-bold bg-[#8067ff] hover:bg-[#7055f5] text-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors" disabled>
          Generate Link, 6-Digit Code &amp; QR
        </button>
        <button id="clearSendBtn" class="hidden border-0 rounded-[11px] py-3 px-4 font-bold bg-[#263752] hover:bg-[#314668] text-[#e9eff9] cursor-pointer transition-colors">
          Clear
        </button>
      </div>

      <div id="shareArea" class="hidden mt-5 space-y-4">
        <!-- Option 1: Auto-generated 6-digit code -->
        <div>
          <label class="block text-[#aab8ca] text-xs mb-1.5">Option 1 · 6-digit code</label>
          <div class="flex gap-2">
            <input id="shareCode" readonly class="min-w-0 flex-1 bg-[#0b1525] border border-[#344761] rounded-[10px] px-3 py-2.5 text-lg font-mono font-bold tracking-[0.35em] text-[#a9f0d0] text-center">
            <button id="copyCodeBtn" class="border-0 rounded-[11px] px-4 py-2.5 font-bold bg-[#263752] hover:bg-[#314668] text-[#e9eff9] whitespace-nowrap cursor-pointer transition-colors">Copy</button>
          </div>
        </div>

        <!-- Option 2: Share link -->
        <div>
          <label class="block text-[#aab8ca] text-xs mb-1.5">Option 2 · Share link</label>
          <div class="flex gap-2">
            <input id="shareLink" readonly class="min-w-0 flex-1 bg-[#0b1525] border border-[#344761] rounded-[10px] p-3 text-xs sm:text-sm text-[#e9eff9]">
            <button id="copyBtn" class="border-0 rounded-[11px] px-4 py-3 font-bold bg-[#263752] hover:bg-[#314668] text-[#e9eff9] whitespace-nowrap cursor-pointer transition-colors">Copy</button>
          </div>
        </div>

        <!-- Option 3: QR Code -->
        <div class="flex items-center gap-3 sm:gap-4 pt-1">
          <div id="qr" class="bg-white p-2 rounded-[10px] w-[108px] h-[108px] grid place-items-center shrink-0 overflow-hidden"></div>
          <div>
            <span class="block text-[#aab8ca] text-xs mb-1">Option 3 · QR code</span>
            <strong class="block mb-1 text-sm">Scan to open &amp; connect</strong>
            <p class="text-[#9ba9bd] text-xs leading-relaxed m-0">Scan with a phone camera or the Receiver QR scanner.</p>
          </div>
        </div>

        <div class="text-xs text-[#b5c3d6] flex items-center gap-2 pt-2">
          <span class="w-2 h-2 rounded-full bg-[#f2b84b] shrink-0"></span>
          <span id="senderStatus">Waiting for receiver to connect…</span>
        </div>

        <div id="sendSource" class="hidden text-xs text-[#a9f0d0] bg-[#10292d] border border-[#1f4d4b] rounded-[9px] px-3 py-2 break-words"></div>

        <div>
          <div class="h-2 rounded-full bg-[#273750] overflow-hidden">
            <div id="sendProgress" class="h-full w-0 bg-[#8d79ff] transition-[width] duration-150"></div>
          </div>
          <div class="flex justify-between text-[#9ba9bd] text-[11px] mt-1.5">
            <span id="sendPct">0%</span>
            <span id="sendBytes">Ready</span>
          </div>
        </div>

        <div class="flex gap-2">
          <button id="sendBtn" class="flex-1 border-0 rounded-[11px] py-3 px-4 font-bold bg-[#8067ff] hover:bg-[#7055f5] text-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors" disabled>
            Send selected file
          </button>
          <button id="stopSendBtn" class="hidden border-0 rounded-[11px] py-3 px-4 font-bold bg-[#991b1b] hover:bg-[#b91c1c] text-white cursor-pointer transition-colors">
            Stop
          </button>
        </div>
      </div>
    </section>
  `;
}
