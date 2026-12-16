// Deteksi HP untuk halaman publik (QR P2H dan inspeksi). Dipakai di server component.
export const MOBILE_UA = /Android|iPhone|iPod|Windows Phone|Mobile|BlackBerry|Opera Mini/i;

export function isPhone(h, c) {
  if (process.env.MOBILE_UI === 'off') return false;
  try {
    if (c && c.get('spip_view') && c.get('spip_view').value === 'desktop') return false;
    return MOBILE_UA.test((h && h.get('user-agent')) || '');
  } catch {
    return false;
  }
}
