// Validasi input dari halaman checklist (dipakai API di server).
export const NRP_RE = /^[A-Z0-9]{4,15}$/;

export function cleanNrp(v) {
  return String(v || '').trim().toUpperCase();
}

export function cleanText(v, max) {
  return String(v || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export const SLUG_RE = /^[a-z0-9]{6,24}$/;

// Tanda tangan digital: gambar PNG (data URL) dari kanvas. Mengembalikan '' bila tidak valid.
export function cleanSignature(v) {
  const s = String(v || '');
  const pre = 'data:image/png;base64,';
  if (!s.startsWith(pre) || s.length > 160000 || s.length < pre.length + 200) return '';
  const b64 = s.slice(pre.length);
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) return '';
  // Awal berkas PNG: 89 50 4E 47 -> "iVBORw0KGgo" dalam base64.
  if (!b64.startsWith('iVBORw0KGgo')) return '';
  return s;
}
