import MHead from '@/components/m/MHead';
import { Chip, Item, Row, KpiRow } from '@/components/m/MList';
import { loadLatest, sisaText } from '@/lib/ujiriksa';
import { fmtDate } from '@/lib/format';

export const metadata = { title: 'Uji Riksa' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

export default async function Page({ searchParams }) {
  const st = ['ok', 'soon', 'exp'].includes(one(searchParams.st)) ? one(searchParams.st) : '';
  let all = null;
  try { all = await loadLatest({}); } catch { all = null; }
  const c = { ok: 0, soon: 0, exp: 0 };
  (all || []).forEach((r) => { if (c[r.st.key] !== undefined) c[r.st.key] += 1; });
  const rows = (all || []).filter((r) => !st || r.st.key === st);
  return (
    <>
      <MHead title="Uji Riksa" sub="Masa berlaku peralatan" />
      <KpiRow base="/m/uji-riksa" active={st} items={[['', 'Semua', (all || []).length], ['ok', 'Berlaku', c.ok, 'ok'], ['soon', 'Segera habis', c.soon, 'soon'], ['exp', 'Expired', c.exp, 'exp']]} />
      {!all && <p className="mb-empty">Data belum bisa dimuat.</p>}
      <div className="mb-list">
        {all && rows.length === 0 && <p className="mb-empty">Tidak ada data.</p>}
        {rows.map((r) => (
          <Item key={r.id} title={r.kode_unit || r.jenis_alat} sub={`${r.jenis_alat}${r.lokasi ? ` · ${r.lokasi}` : ''}`} chip={<Chip k={r.st.key}>{r.st.label}</Chip>} meta={r.berlaku_sampai ? `s.d. ${fmtDate(r.berlaku_sampai)}` : ''}>
            <Row k="Sisa masa berlaku" v={r.st.days == null ? '' : sisaText(r.st.days)} />
            <Row k="Merk / type" v={r.merk_type} />
            <Row k="No. seri" v={r.no_seri} />
            <Row k="Kapasitas" v={r.kapasitas} />
            <Row k="No. surat" v={r.no_surat} />
            <Row k="Pemeriksaan" v={r.jenis_pemeriksaan} />
            <Row k="Tanggal uji" v={r.tanggal_uji ? fmtDate(r.tanggal_uji) : ''} />
            <Row k="Penerbit" v={r.penerbit} />
          </Item>
        ))}
      </div>
    </>
  );
}
