import CountNum from '@/components/CountNum';
import Link from 'next/link';
import OpShell from '@/components/op/OpShell';
import MIcon from '@/components/m/MIcon';
import { loadOpBoard, loadOpTemuan } from '@/lib/opData';
import { fmtDate, jakartaToday } from '@/lib/format';

export const metadata = { title: 'Beranda' };
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

const TILES = [
  ['P2H', '/op/p2h', 'p2h', 'belum'],
  ['Riwayat', '/op/riwayat', 'his', ''],
  ['Temuan', '/op/temuan', 'tem', 'tem'],
];

// Beranda operator alat angkat: tiga pilihan utama dan ringkasan P2H hari ini.
export default async function Page() {
  let b = null; let t = null;
  try { [b, t] = await Promise.all([loadOpBoard(), loadOpTemuan('terbuka')]); } catch { b = null; t = null; }
  const today = jakartaToday();
  const d = new Date(`${today}T00:00:00+07:00`);
  const badge = { belum: b ? b.kpi.belum : 0, tem: t ? t.terbuka : 0 };
  return (
    <OpShell>
      <header className="mbx-top">
        <div className="mbx-who">
          <span className="mbx-av" aria-hidden="true">OP</span>
          <div>
            <small>Selamat bekerja</small>
            <b>Operator Alat Angkat</b>
            <span>{HARI[d.getDay()]}, {fmtDate(today)}</span>
          </div>
        </div>
      </header>

      <section className="mbx-wallet" aria-label="Ringkasan P2H hari ini">
        <div className="mbx-wl">Belum P2H hari ini</div>
        <div className="mbx-wv">{b ? <CountNum value={b.kpi.belum} /> : '–'} <small style={{ fontSize: 14, fontWeight: 600 }}>unit</small></div>
        <div className="mbx-ws">{b ? `${b.kpi.sudah} dari ${b.kpi.total} unit alat angkat sudah P2H. ${b.kpi.belumAppr} P2H menunggu persetujuan atasan.` : 'Data belum bisa dimuat.'}</div>
        <div className="mbx-btns">
          <Link href="/op/p2h" className="mbx-b">P2H</Link>
          <Link href="/op/riwayat" className="mbx-b">Riwayat</Link>
          <Link href="/op/dashboard" className="mbx-b">Dashboard</Link>
        </div>
      </section>

      <section className="mb-card mb-menu">
        <div className="mb-tiles op3">
          {TILES.map(([label, href, ic, bk]) => (
            <Link key={href} href={href} className="mb-tile">
              <span className="mb-orb">
                <MIcon n={ic} size={30} />
                {bk && badge[bk] > 0 && <i className="mb-dot bad">{badge[bk] > 99 ? '99+' : badge[bk]}</i>}
              </span>
              <em>{label}</em>
            </Link>
          ))}
        </div>
      </section>

      <p className="mb-note">Lakukan P2H sebelum unit dioperasikan setiap shift. Pilih P2H, pilih unit, lalu isi checklist.</p>
    </OpShell>
  );
}
