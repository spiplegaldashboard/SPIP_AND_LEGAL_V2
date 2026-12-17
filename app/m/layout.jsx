import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE, verifyToken } from '@/lib/auth';
import MBottomNav from '@/components/m/MBottomNav';
import SwRegister from '@/components/m/SwRegister';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = {
  title: 'Monitoring SPIP',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'SPIP', statusBarStyle: 'black-translucent' },
  icons: { apple: '/icons/apple-touch-icon.png' },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#2a0a0e' };

export default async function MLayout({ children }) {
  // Pemeriksaan kedua, selain middleware.
  if (!(await verifyToken(cookies().get(COOKIE)?.value))) redirect('/login?next=/m');
  return (
    <div className="mb">
      <div className="mb-body">{children}</div>
      <MBottomNav />
      <SwRegister />
    </div>
  );
}
