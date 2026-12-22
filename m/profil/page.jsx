import Link from 'next/link';
import MHead from '@/components/m/MHead';
import MInstall from '@/components/m/MInstall';
import LogoutButton from '@/components/m/LogoutButton';

export const metadata = { title: 'Profil' };

export default function Page() {
  return (
    <>
      <MHead title="Profil" sub="Pengaturan aplikasi" />
      <section className="mb-card">
        <h2 className="mb-h">Pasang di layar utama <small>iOS dan Android</small></h2>
        <p className="mb-note">Dengan dipasang, aplikasi terbuka layar penuh seperti aplikasi biasa dan punya ikon sendiri.</p>
        <MInstall />
      </section>
      <section className="mb-card">
        <h2 className="mb-h">Tampilan</h2>
        <Link href="/api/view?mode=desktop" className="mb-btn ghost block">Pakai tampilan komputer</Link>
      </section>
      <LogoutButton />
    </>
  );
}
