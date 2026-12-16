import Link from 'next/link';
import MHead from '@/components/m/MHead';
import Tile from '@/components/m/MTile';
import MInstall from '@/components/m/MInstall';
import LogoutButton from '@/components/m/LogoutButton';
import { MENU } from '@/lib/mobileMenu';
import { loadMobileSummary } from '@/lib/mobileData';

export const metadata = { title: 'Aplikasi' };

export default async function Page() {
  const sum = await loadMobileSummary();
  const hp = MENU.filter((m) => !m.desktop);
  const lain = MENU.filter((m) => m.desktop);
  return (
    <>
      <MHead title="Aplikasi" sub="Semua menu" />
      <section className="mb-card">
        <h2 className="mb-h">Menu utama</h2>
        <div className="mb-tiles">{hp.map((m) => <Tile key={m.key} m={m} sum={sum} />)}</div>
      </section>
      <section className="mb-card">
        <h2 className="mb-h">Tampilan lengkap <small>buka halaman versi besar</small></h2>
        <div className="mb-tiles">{lain.map((m) => <Tile key={m.key} m={m} sum={sum} />)}</div>
        <p className="mb-note">Halaman ini memakai tabel lebar. Putar HP ke mode lanskap agar lebih nyaman.</p>
      </section>
      <section className="mb-card">
        <h2 className="mb-h">Pasang di layar utama <small>iOS dan Android</small></h2>
        <MInstall />
      </section>
      <Link href="/api/view?mode=desktop" className="mb-btn ghost block">Buka seluruh aplikasi versi komputer</Link>
      <LogoutButton />
    </>
  );
}
