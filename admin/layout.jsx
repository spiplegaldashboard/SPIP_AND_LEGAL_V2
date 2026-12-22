import AdminNav from '@/components/AdminNav';
import UjiTicker from '@/components/UjiTicker';
import NavProgress from '@/components/NavProgress';
import FxInit from '@/components/FxInit';
import SwRegister from '@/components/m/SwRegister';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;

export default async function AdminLayout({ children }) {
  // Pemeriksaan kedua, selain middleware.
  if (!(await verifyToken(cookies().get(COOKIE)?.value))) redirect('/login');
  return (
    <>
      <NavProgress />
      <SwRegister />
      <FxInit />
      <AdminNav />
      <UjiTicker />
      <main className="wrap page">{children}</main>
    </>
  );
}
