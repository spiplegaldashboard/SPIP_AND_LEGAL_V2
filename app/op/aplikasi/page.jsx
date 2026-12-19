import Link from 'next/link';
import OpShell from '@/components/op/OpShell';
import OpHead from '@/components/op/OpHead';
import MIcon from '@/components/m/MIcon';
import MInstall from '@/components/m/MInstall';

export const metadata = { title: 'Aplikasi' };
const MENU = [
  ['P2H', 'Isi P2H unit alat angkat', '/op/p2h', 'p2h'],
  ['Riwayat P2H', 'Kalender dan daftar P2H per unit', '/op/riwayat', 'his'],
  ['Temuan P2H', 'Temuan yang masih terbuka dan yang selesai', '/op/temuan', 'tem'],
  ['Dashboard P2H', 'Status P2H semua unit hari ini', '/op/dashboard', 'dash'],
];

export default function Page() {
  return (
    <OpShell>
      <OpHead title="Aplikasi" sub="Menu operator alat angkat" />
      <section className="mb-card">
        <h2 className="mb-h">Semua menu</h2>
        <div className="mb-list">
          {MENU.map(([t, s, href, ic]) => (
            <Link key={href} href={href} className="mb-bid op-menu">
              <span className="mb-orb"><MIcon n={ic} size={26} /></span>
              <span><b>{t}</b><small>{s}</small></span>
            </Link>
          ))}
        </div>
      </section>
      <section className="mb-card">
        <h2 className="mb-h">Pasang di layar utama <small>iOS dan Android</small></h2>
        <MInstall />
      </section>
    </OpShell>
  );
}
