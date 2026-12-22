import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE, verifyToken } from '@/lib/auth';
import MBottomNav from '@/components/m/MBottomNav';
import OsAttr from '@/components/m/OsAttr';
import FxInit from '@/components/FxInit';
import SwRegister from '@/components/m/SwRegister';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = {
  title: 'Monitoring SPIP',
  manifest: '/api/spip-manifest',
  appleWebApp: { capable: true, title: 'SPIP', statusBarStyle: 'black-translucent' },
  icons: { apple: '/icons/apple-touch-icon.png' },
};
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#031c1a' };

export default async function MLayout({ children }) {
  // Pemeriksaan kedua, selain middleware.
  if (!(await verifyToken(cookies().get(COOKIE)?.value))) redirect('/login?next=/m');
  return (
    <div className="mb">
      <OsAttr />
      <div className="mb-body">{children}</div>
      <MBottomNav />
      <SwRegister />
      <FxInit />
    </div>
  );
}
