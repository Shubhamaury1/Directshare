export function ReceiverCard() {
  return `
    <section class="bg-[#121d30] border border-[#26364e] rounded-[20px] p-5 sm:p-6 shadow-[0_18px_50px_rgba(0,0,0,0.15)]" id="receiverCard">
      <div class="flex items-center justify-between mb-5">
        <div>
          <div class="text-[10px] tracking-[1.5px] text-[#9ba9bd] font-extrabold">02 / RECEIVER</div>
          <h2 class="text-[23px] font-bold my-1">Receive a file</h2>
        </div>
        <span class="hidden sm:inline-block text-[10px] text-[#a9f0d0] bg-[#123b35] px-2.5 py-1.5 rounded-full">No account needed</span>
      </div>

      <p class="text-[#9ba9bd] text-sm leading-relaxed mt-0 mb-4">
        Paste the sharing link, enter the 6-digit code, or scan the QR code to connect.
      </p>

      <div class="flex gap-2">
        <input id="roomInput" placeholder="Paste link or 6-digit code" class="min-w-0 flex-1 bg-[#0b1525] border border-[#344761] rounded-[10px] p-3 text-xs sm:text-sm text-[#e9eff9]">
        <button id="joinBtn" class="border-0 rounded-[11px] px-4 py-3 font-bold bg-[#263752] hover:bg-[#314668] text-[#e9eff9] whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
          Connect
        </button>
        <button id="clearReceiveBtn" class="hidden border-0 rounded-[11px] px-4 py-3 font-bold bg-[#263752] hover:bg-[#314668] text-[#e9eff9] whitespace-nowrap cursor-pointer transition-colors">
          Clear
        </button>
      </div>

      <button id="scanQrBtn" class="w-full mt-3 border border-[#344761] rounded-[11px] py-2.5 px-4 text-xs font-semibold bg-[#0d1727] hover:border-[#9b8aff] text-[#d5e0f0] cursor-pointer transition-colors">
        Scan QR Code with Camera
      </button>

      <div id="qrScannerBox" class="hidden mt-3 bg-[#0b1525] border border-[#344761] rounded-[12px] p-3 space-y-2">
        <video id="qrVideo" class="w-full rounded-[8px] bg-black max-h-[220px] object-cover" playsinline muted></video>
        <div class="flex items-center justify-between gap-2">
          <span id="qrScanHint" class="text-[11px] text-[#9ba9bd]">Point camera at sender's QR code…</span>
          <button id="closeScanBtn" class="border-0 rounded-[8px] px-3 py-1.5 text-xs font-semibold bg-[#263752] hover:bg-[#314668] text-[#e9eff9] cursor-pointer">
            Close
          </button>
        </div>
      </div>

      <div id="receiveInfo" class="hidden mt-5 space-y-2.5">
        <strong id="receiveName" class="block break-all">Incoming file</strong>
        <span id="receiveSize" class="block text-[#9ba9bd] text-sm"></span>
        <div id="receiveDest" class="hidden text-xs text-[#a9f0d0] bg-[#10292d] border border-[#1f4d4b] rounded-[9px] px-3 py-2 break-words"></div>
        <div>
          <div class="h-2 rounded-full bg-[#273750] overflow-hidden mt-2">
            <div id="receiveProgress" class="h-full w-0 bg-[#8d79ff] transition-[width] duration-150"></div>
          </div>
          <div class="flex justify-between text-[#9ba9bd] text-[11px] mt-1.5">
            <span id="receivePct">0%</span>
            <span id="receiveBytes">Waiting…</span>
          </div>
        </div>
        <div class="flex gap-2 mt-3">
          <button id="saveBtn" class="hidden flex-1 border-0 rounded-[11px] py-3 px-4 font-bold bg-[#8067ff] hover:bg-[#7055f5] text-white cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
            Choose save location
          </button>
          <button id="stopReceiveBtn" class="hidden border-0 rounded-[11px] py-3 px-4 font-bold bg-[#991b1b] hover:bg-[#b91c1c] text-white cursor-pointer transition-colors">
            Stop
          </button>
          <a id="viewFileBtn" target="_blank" rel="noopener" class="hidden border-0 rounded-[11px] py-3 px-4 font-bold bg-[#123b35] hover:bg-[#174d45] text-[#a9f0d0] no-underline text-center cursor-pointer transition-colors">
            View File
          </a>
        </div>
      </div>

      <div id="receiverStatus" class="text-xs text-[#9ba9bd] flex items-center gap-2 mt-4">Ready to connect.</div>
    </section>
  `;
}
