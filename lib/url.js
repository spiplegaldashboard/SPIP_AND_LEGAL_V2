import { headers } from 'next/headers';

// Alamat dasar aplikasi, dipakai untuk link per aset dan QR.
export function baseUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, '');
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  // Netlify: alamat utama situs (bukan alamat deploy sementara yang bisa bersifat privat).
  if (/^https:\/\//.test(process.env.URL || '')) return process.env.URL.replace(/\/$/, '');
  const h = headers();
  const host = h.get('x-forwarded-host') || h.get('host') || 'localhost:3000';
  const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') ? 'http' : 'https');
  return `${proto}://${host}`;
}

export const assetUrl = (base, slug) => `${base}/i/${slug}`;
