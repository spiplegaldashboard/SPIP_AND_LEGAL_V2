// Manifest aplikasi operator. Disajikan lewat route API agar tipe isinya benar di semua hosting.
export const dynamic = 'force-static';

export function GET() {
  const body = {
    id: '/op',
    name: 'P2H Operator Alat Angkat',
    short_name: 'P2H Operator',
    description: 'P2H, riwayat P2H, dan temuan P2H untuk operator alat angkat.',
    start_url: '/op',
    scope: '/op',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#031c1a',
    theme_color: '#031c1a',
    lang: 'id',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
