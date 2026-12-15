import MHead from '@/components/m/MHead';
import { Chip, Item, Row, KpiRow } from '@/components/m/MList';
import { loadRecom } from '@/lib/recom';
import { sisaText } from '@/lib/recomShared';
import { fmtDate } from '@/lib/format';

export const metadata = { title: 'Recom' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

export default async function Page({ searchParams }) {
  const st = ['ok', 'soon', 'exp', 'belum', 'masalah'].includes(one(searchParams.st)) ? one(searchParams.st) : '';
  let d = null;
  try { d = await loadRecom({ st }); } catch { d = null; }
  const k = d ? d.kpi : { total: 0, ok: 0, soon: 0, exp: 0, belum: 0, open: 0 };
  return (
    <>
      <MHead title="Recom" sub="Re-commissioning unit" />
      <KpiRow base="/m/recom" active={st} items={[['', 'Semua', k.total], ['ok', 'Berlaku', k.ok, 'ok'], ['soon', 'Segera habis', k.soon, 'soon'], ['exp', 'Expired', k.exp, 'exp'], ['belum', 'Belum', k.belum, 'exp']]} />
      {d && <p className="mb-note">Capaian recom {String(k.pct).replace('.', ',')}% · temuan open {k.open}</p>}
      {!d && <p className="mb-empty">Data belum bisa dimuat.</p>}
      <div className="mb-list">
        {d && d.rows.length === 0 && <p className="mb-empty">Tidak ada data.</p>}
        {d && d.rows.map((r) => (
          <Item key={r.id} title={r.kode} sub={`${r.merk || ''}${r.area ? ` · ${r.area}` : ''}`} chip={<Chip k={r.st.key}>{r.st.label}</Chip>} meta={r.berlaku_sampai ? `s.d. ${fmtDate(r.berlaku_sampai)}` : ''}>
            <Row k="Sisa masa berlaku" v={r.st.days == null ? '' : sisaText(r.st.days)} />
            <Row k="Perusahaan" v={r.perusahaan} />
            <Row k="Periode" v={r.periode} />
            <Row k="Tanggal recom" v={r.tgl_recom ? fmtDate(r.tgl_recom) : ''} />
            <Row k="Lulus recom" v={r.tgl_lulus ? fmtDate(r.tgl_lulus) : ''} />
            <Row k="Temuan open / progress / closed" v={r.log_id ? `${r.open_n} / ${r.prog_n} / ${r.closed_n}` : ''} />
            <Row k="Keterangan" v={r.keterangan} />
          </Item>
        ))}
      </div>
    </>
  );
}
