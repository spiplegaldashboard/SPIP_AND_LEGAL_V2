import Link from 'next/link';
import MBrand from '@/components/m/MBrand';
import LogoutButton from '@/components/m/LogoutButton';
import MIcon from '@/components/m/MIcon';
import MSearch from '@/components/m/MSearch';
import Tile from '@/components/m/MTile';
import { MENU } from '@/lib/mobileMenu';
import { loadMobileSummary, badgeOf } from '@/lib/mobileData';
import { fmtDate, jakartaToday } from '@/lib/format';

export const metadata = { title: 'Beranda' };
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export default async function Page() {
  const sum = await loadMobileSummary();
  const today = jakartaToday();
  const d = new Date(`${today}T00:00:00+07:00`);
  const main = MENU.filter((m) => !m.desktop);
  const rest = MENU.filter((m) => m.desktop);
  const cards = [
    ['Sertifikat', '/m/sertifikat', sum.sert, [['ok', 'Aktif'], ['soon', 'Segera habis'], ['exp', 'Non-aktif']]],
    ['Uji Riksa', '/m/uji-riksa', sum.uji, [['ok', 'Berlaku'], ['soon', 'Segera habis'], ['exp', 'Expired']]],
    ['Kalibrasi', '/m/kalibrasi', sum.kal, [['ok', 'Berlaku'], ['soon', 'Segera habis'], ['exp', 'Expired']]],
    ['Recom', '/m/recom', sum.rec, [['ok', 'Berlaku'], ['soon', 'Segera habis'], ['exp', 'Expired']]],
  ];
  return (
    <>
      <header className="mb-hero">
        <div className="mb-hero-top">
          <MBrand size="md" />
          <div className="mb-hero-act">
            <Link href="/m/info" className="mb-circ" aria-label="Info perhatian"><MIcon n="bell" size={20} /></Link>
            <LogoutButton icon />
          </div>
        </div>
        <h1>Monitoring SPIP<span> &amp; Legal Compliance</span></h1>
        <p className="mb-who"><b>Halo, Tim Plant</b><i /><span>PLANT · Workshop</span></p>
      </header>

      <section className="mb-card mb-menu">
        <div className="mb-tiles">
          {main.map((m) => <Tile key={m.key} m={m} sum={sum} />)}
          <Link href="/m/aplikasi" className="mb-tile">
            <span className="mb-orb more"><MIcon n="more" size={28} /></span>
            <em>+{rest.length} lainnya</em>
          </Link>
        </div>
      </section>

      <MSearch menu={MENU} />

      <section className="mb-card">
        <h2 className="mb-h">Status legal <small>{HARI[d.getDay()]}, {fmtDate(today)}</small></h2>
        <div className="mb-sum">
          {cards.map(([name, href, o, parts]) => (
            <Link key={name} href={href} className="mb-sum-row">
              <b>{name}</b>
              <span className="mb-sum-cols">
                {o ? parts.map(([k, l]) => <span key={k} className={`mb-sc ${k}`}><b>{o[k] || 0}</b><em>{l}</em></span>) : <em>Data belum bisa dimuat</em>}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
