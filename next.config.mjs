/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  experimental: {
    instrumentationHook: true,
    // Halaman admin selalu ambil data terbaru, tidak memakai cache navigasi di browser.
    // Kerangka loading yang di-prefetch boleh dipakai ulang 30 detik agar klik terasa instan; data tetap diambil baru.
    staleTimes: { dynamic: 0, static: 30 },
  },
  async headers() {
    const longCache = [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }];
    return [
      { source: '/bg/:path*', headers: longCache },
      { source: '/logos/:path*', headers: longCache },
      { source: '/icons/:path*', headers: longCache },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
  },
};

export default nextConfig;
