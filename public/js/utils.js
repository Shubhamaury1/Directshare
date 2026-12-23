export const $ = (id) => document.getElementById(id);

export function formatBytes(n) {
  if (!Number.isFinite(n)) return "";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(i ? 2 : 0)} ${units[i]}`;
}

export function formatEta(transferred, total, startTimeMs) {
  if (!startTimeMs || !total || transferred <= 0 || transferred >= total) return "";
  const elapsedSec = (Date.now() - startTimeMs) / 1000;
  if (elapsedSec < 0.8) return "";
  const bytesPerSec = transferred / elapsedSec;
  if (!Number.isFinite(bytesPerSec) || bytesPerSec <= 0) return "";
  const sec = Math.max(1, Math.round((total - transferred) / bytesPerSec));
  if (sec < 60) return `~${sec}s left`;
  const min = Math.floor(sec / 60);
  const remSec = sec % 60;
  if (min < 60) return `~${min}m ${remSec}s left`;
  const hr = Math.floor(min / 60);
  const remMin = min % 60;
  return `~${hr}h ${remMin}m left`;
}

export function setStatus(id, msg) {
  const el = $(id);
  if (el) el.textContent = msg;
}

/**
 * Extracts a 6-digit numeric share code from either a full share URL or raw digits.
 */
export function parseShareCode(value) {
  const str = String(value || "").trim();
  const urlMatch = str.match(/(?:\/s\/|\/share\/)(\d{6})(?:$|[?#/])/);
  if (urlMatch) return urlMatch[1];
  const digits = str.replace(/\D/g, "");
  return digits.length >= 6 ? digits.slice(-6) : digits;
}

export async function copyToClipboard(text, btn, defaultLabel = "Copy") {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const tmp = document.createElement("textarea");
    tmp.value = text;
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand("copy");
    tmp.remove();
  }
  if (btn) {
    btn.textContent = "Copied!";
    setTimeout(() => {
      btn.textContent = defaultLabel;
    }, 1500);
  }
}
