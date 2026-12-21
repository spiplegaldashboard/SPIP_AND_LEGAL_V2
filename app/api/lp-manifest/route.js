// Manifest aplikasi operator. Disajikan lewat route API agar tipe isinya benar di semua hosting.
export const dynamic = 'force-static';

export function GET() {
  const body = {
    id: '/lp',
    name: 'Form Lifting Plan',
    short_name: 'Lifting Plan',
    description: 'Form pengisian Lifting Plan mobile crane.',
    start_url: '/lp',
    scope: '/lp',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#031c1a',
    theme_color: '#031c1a',
    lang: 'id',
    icons: [
      { src: '/icons/lp-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/lp-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/lp-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/manifest+json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
