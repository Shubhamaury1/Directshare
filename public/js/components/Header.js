export function Header() {
  return `
    <header class="flex items-center justify-between mb-10 sm:mb-14">
      <a class="text-[19px] font-extrabold text-white no-underline tracking-tight flex items-center" href="/">
        <span class="inline-grid place-items-center w-8 h-8 rounded-[10px] bg-[#7c5cff] mr-2">↗</span>
        DirectShare
      </a>
      <span class="text-[8px] sm:text-[10px] tracking-[1.5px] text-[#9ba9bd] font-extrabold">PRIVATE · PEER TO PEER</span>
    </header>

    <section class="mb-7">
      <div class="text-[10px] tracking-[1.5px] text-[#9ba9bd] font-extrabold">NO CLOUD STORAGE</div>
      <h1 class="text-[36px] sm:text-[56px] leading-[1.04] tracking-[-0.04em] font-bold my-3">
        Files go straight<br>
        <span class="text-[#9b8aff]">from device to device.</span>
      </h1>
      <p class="text-[#9ba9bd] leading-relaxed max-w-[570px]">
        Select a file, share via link, 6-digit code, or QR code, and let another person download directly from your device.
      </p>
    </section>
  `;
}
