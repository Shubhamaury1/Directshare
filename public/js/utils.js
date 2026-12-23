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
