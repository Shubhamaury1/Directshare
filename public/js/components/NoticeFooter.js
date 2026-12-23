export function NoticeFooter() {
  return `
    <section class="border border-[#594b2b] bg-[#292316] rounded-[14px] p-4 text-[#f4d99c] text-xs leading-relaxed">
      <strong class="block mb-1">Important about large files</strong>
      <p class="m-0 text-[#d1c19b]">
        DirectShare does not store files. The sender's browser/device must remain open and connected. For very large downloads, use a Chromium desktop browser with file-saving support. Mobile browsers may limit how much data can be kept in memory. If the connection or power is interrupted, reconnect and restart the transfer; this starter version does not persist partial files across a full browser/device shutdown.
      </p>
    </section>

    <footer class="text-center text-[#6f8098] text-[11px] py-7">
      DirectShare · Direct transfer with WebRTC · Signaling server handles connection setup only
    </footer>
  `;
}
