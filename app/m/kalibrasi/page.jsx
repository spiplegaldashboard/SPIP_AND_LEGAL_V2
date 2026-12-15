import MHead from '@/components/m/MHead';
import { Chip, Item, Row, KpiRow } from '@/components/m/MList';
import { loadKalibrasi } from '@/lib/kalibrasi';
import { sisaText } from '@/lib/kalibrasiShared';
import { fmtDate } from '@/lib/format';

export const metadata = { title: 'Kalibrasi' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

export default async function Page({ searchParams }) {
  const st = ['ok', 'soon', 'exp', 'belum'].includes(one(searchParams.st)) ? one(searchParams.st) : '';
  let d = null;
  try { d = await loadKalibrasi({ st }); } catch { d = null; }
  const k = d ? d.kpi : { total: 0, ok: 0, soon: 0, exp: 0, belum: 0 };
  return (
    <>
      <MHead title="Kalibrasi" sub="Alat ukur dan torque wrench" />
      <KpiRow base="/m/kalibrasi" active={st} items={[['', 'Semua', k.total], ['ok', 'Berlaku', k.ok, 'ok'], ['soon', 'Segera habis', k.soon, 'soon'], ['exp', 'Expired', k.exp, 'exp'], ['belum', 'Belum', k.belum, 'exp']]} />
      {!d && <p className="mb-empty">Data belum bisa dimuat.</p>}
      <div className="mb-list">
        {d && d.rows.length === 0 && <p className="mb-empty">Tidak ada data.</p>}
        {d && d.rows.map((r) => (
          <Item key={r.id} title={r.kode} sub={`${r.jenis}${r.lokasi ? ` · ${r.lokasi}` : ''}`} chip={<Chip k={r.st.key}>{r.st.label}</Chip>} meta={r.berlaku ? `s.d. ${fmtDate(r.berlaku)}` : ''}>
            <Row k="Sisa masa berlaku" v={r.st.days == null ? '' : sisaText(r.st.days)} />
            <Row k="Interval" v={r.bulan ? `${r.bulan} bulan` : ''} />
            <Row k="Merk" v={r.merk} />
            <Row k="No. seri" v={r.no_seri} />
            <Row k="Terakhir dikalibrasi" v={r.tgl ? fmtDate(r.tgl) : ''} />
            <Row k="Lembaga" v={r.lembaga} />
            <Row k="No. sertifikat" v={r.no_sertifikat} />
          </Item>
        ))}
      </div>
    </>
  );
}
