import Link from 'next/link';
import MHead from '@/components/m/MHead';
import { Chip, Item, Row, KpiRow } from '@/components/m/MList';
import { loadSertifikat } from '@/lib/sertifikat';
import { SERT_BY_KEY, sertName, sisaText } from '@/lib/sertShared';
import { fmtDate } from '@/lib/format';

export const metadata = { title: 'Sertifikat' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
const LBL = { ok: 'Aktif', soon: 'Akan segera habis', exp: 'Non-aktif' };

// Per bidang keahlian (POP, POM, Rigger, dst.): jumlah aktif, akan segera habis, dan non-aktif.
export default async function Page({ searchParams }) {
  const v = one(searchParams.v) === 'sio' ? 'sio' : 'sert';
  const b = one(searchParams.b).slice(0, 80);
  const st = ['ok', 'soon', 'exp'].includes(one(searchParams.st)) ? one(searchParams.st) : '';
  let data = null;
  try { data = await loadSertifikat({ v, all: true }); } catch { data = null; }
  const latest = data ? data.rows.filter((r) => r.latest) : [];
  const bidangOf = (r) => (String(r.bidang || '').trim() || sertName(r.jenis_key)).toUpperCase();
  const groups = new Map();
  latest.forEach((r) => {
    const k = bidangOf(r);
    const g = groups.get(k) || { name: k, ok: 0, soon: 0, exp: 0, n: 0 };
    g[r.st.key] += 1; g.n += 1; groups.set(k, g);
  });
  const list = [...groups.values()].sort((x, y) => (y.exp + y.soon) - (x.exp + x.soon) || y.n - x.n);
  const base = `/m/sertifikat?v=${v}`;
  const tabs = (
    <div className="mb-tabs">
      <Link href="/m/sertifikat" className={v === 'sert' ? 'on' : ''}>Sertifikat</Link>
      <Link href="/m/sertifikat?v=sio" className={v === 'sio' ? 'on' : ''}>SIO</Link>
    </div>
  );

  if (b) {
    const rows = latest.filter((r) => bidangOf(r) === b.toUpperCase() && (!st || r.st.key === st));
    const g = groups.get(b.toUpperCase()) || { ok: 0, soon: 0, exp: 0 };
    const bb = `${base}&b=${encodeURIComponent(b)}`;
    return (
      <>
        <MHead title={b} sub={`${v === 'sio' ? 'SIO' : 'Sertifikat'} · ${g.ok + g.soon + g.exp} orang`} back={base} />
        <KpiRow base={bb} active={st} items={[['', 'Semua', g.ok + g.soon + g.exp], ['ok', 'Aktif', g.ok, 'ok'], ['soon', 'Segera habis', g.soon, 'soon'], ['exp', 'Non-aktif', g.exp, 'exp']]} />
        <div className="mb-list">
          {rows.length === 0 && <p className="mb-empty">Tidak ada data.</p>}
          {rows.map((r) => (
            <Item key={r.id} title={r.nama} sub={`${r.jabatan || '–'}`} chip={<Chip k={r.st.key}>{LBL[r.st.key]}</Chip>} meta={r.berlaku_sampai ? `s.d. ${fmtDate(r.berlaku_sampai)}` : ''}>
              <Row k="Sisa masa berlaku" v={r.st.days == null ? '' : sisaText(r.st.days)} />
              <Row k="Jenis" v={SERT_BY_KEY[r.jenis_key] ? SERT_BY_KEY[r.jenis_key].short : r.jenis_key} />
              <Row k="No. sertifikat" v={r.no_sertifikat} />
              <Row k="Penerbit" v={r.penerbit} />
              <Row k="NRP" v={r.nrp} />
            </Item>
          ))}
        </div>
      </>
    );
  }

  const k = data ? data.kpi : { ok: 0, soon: 0, exp: 0 };
  return (
    <>
      <MHead title="Sertifikat" sub="Per bidang keahlian" />
      {tabs}
      <div className="mb-kpis">
        <div className="mb-kpi ok"><b>{k.ok}</b><span>Aktif</span></div>
        <div className="mb-kpi soon"><b>{k.soon}</b><span>Akan segera habis</span></div>
        <div className="mb-kpi exp"><b>{k.exp}</b><span>Non-aktif</span></div>
      </div>
      {!data && <p className="mb-empty">Data belum bisa dimuat.</p>}
      <div className="mb-list">
        {list.map((g) => (
          <Link key={g.name} href={`${base}&b=${encodeURIComponent(g.name)}`} className="mb-bid">
            <div className="mb-bid-t"><b>{g.name}</b><small>{g.n} orang</small></div>
            <div className="mb-bid-c">
              <span className="mb-chip ok">{g.ok} aktif</span>
              {g.soon > 0 && <span className="mb-chip soon">{g.soon} segera habis</span>}
              {g.exp > 0 && <span className="mb-chip exp">{g.exp} non-aktif</span>}
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
