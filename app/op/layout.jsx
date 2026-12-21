import FxInit from '@/components/FxInit';
import SwRegister from '@/components/m/SwRegister';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = {
  title: 'P2H Operator',
  manifest: '/api/op-manifest',
  appleWebApp: { capable: true, title: 'P2H Operator', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icons/op-192.png', apple: '/icons/op-apple-touch-icon.png' },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#031c1a' };

// Aplikasi operator alat angkat: terbuka tanpa login (seperti link QR P2H), hanya berisi P2H, riwayat, dan temuan.
export default function OpLayout({ children }) {
  return (
    <>
      {children}
      <SwRegister />
      <FxInit />
    </>
  );
}
