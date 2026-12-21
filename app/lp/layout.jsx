import FxInit from '@/components/FxInit';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = {
  title: 'Form Lifting Plan',
  manifest: '/api/lp-manifest',
  appleWebApp: { capable: true, title: 'Lifting Plan', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icons/lp-192.png', apple: '/icons/lp-apple-touch-icon.png' },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#031c1a' };

// Link tersendiri form Lifting Plan: terbuka tanpa login, hanya untuk mengisi dan mengirim Lifting Plan.
export default function LpLayout({ children }) {
  return (
    <>
      {children}
      <FxInit />
    </>
  );
}
