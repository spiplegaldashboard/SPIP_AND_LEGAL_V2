// Deteksi HP untuk halaman publik (QR P2H dan inspeksi). Dipakai di server component.
export const MOBILE_UA = /Android|iPhone|iPod|Windows Phone|Mobile|BlackBerry|Opera Mini/i;

// Cookie tampilan komputer sengaja diabaikan di sini: halaman QR harus selalu tampil aplikasi di HP.
export function isPhone(h) {
  if (process.env.MOBILE_UI === 'off') return false;
  try {
    return MOBILE_UA.test((h && h.get('user-agent')) || '');
  } catch {
    return false;
  }
}
