export const dynamic = 'force-static';

export default function manifest() {
  return {
    name: 'Monitoring SPIP & Legal Compliance',
    short_name: 'SPIP',
    description: 'Monitoring SPIP, uji riksa, kalibrasi, sertifikat keahlian, recom, dan P2H.',
    start_url: '/m',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#06201e',
    theme_color: '#06201e',
    lang: 'id',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
