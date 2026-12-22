import OpShell from '@/components/op/OpShell';
import OpHead from '@/components/op/OpHead';
import TabDrop from '@/components/TabDrop';
import { Chip, Item, Row } from '@/components/m/MList';
import { loadOpTemuan } from '@/lib/opData';
import { fmtDate } from '@/lib/format';

export const metadata = { title: 'Temuan P2H' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';
const ST = { menunggu: ['exp', 'Menunggu'], progres: ['soon', 'Progres'], closing: ['ok', 'Selesai'] };
const FILT = [['terbuka', 'Masih terbuka'], ['selesai', 'Selesai'], ['semua', 'Semua']];

// Temuan P2H alat angkat (hanya lihat). Penanganan dicatat oleh admin dan atasan.
export default async function Page({ searchParams }) {
  const st = FILT.some(([k]) => k === one((searchParams || {}).st)) ? one(searchParams.st) : 'terbuka';
  let d = null;
  try { d = await loadOpTemuan(st); } catch { d = null; }
  const rows = d ? d.detail.slice(0, 60) : [];
  return (
    <OpShell>
      <OpHead title="Temuan P2H" sub="Poin rusak dari P2H alat angkat" back="/op" />
      <TabDrop className="mbd" label="Filter temuan" items={FILT.map(([k, l]) => ({ href: `/op/temuan?st=${k}`, label: l, on: st === k }))} />
      {d && <p className="mb-note">{d.terbuka} temuan masih terbuka{d.kritis ? `, ${d.kritis} di antaranya kritis` : ''}.</p>}
      {!d && <p className="mb-empty">Data belum bisa dimuat.</p>}
      <div className="mb-list">
        {d && rows.length === 0 && <p className="mb-empty">Tidak ada temuan pada pilihan ini.</p>}
        {rows.map((r) => {
          const [ck, cl] = ST[r.status] || ['na', r.status];
          return (
            <Item key={r.fid} title={`${r.kode} · ${r.poin}`} sub={r.ket || ''} meta={fmtDate(r.tgl)} chip={<Chip k={r.kritis && r.status !== 'closing' ? 'exp' : ck}>{r.kritis && r.status !== 'closing' ? `Kritis · ${cl}` : cl}</Chip>}>
              <Row k="Jenis alat" v={r.item} />
              <Row k="Lokasi" v={r.lokasi} />
              <Row k="Pemeriksa" v={r.pemeriksa} />
              {r.umur != null ? <Row k="Umur temuan" v={`${r.umur} hari`} /> : null}
            </Item>
          );
        })}
      </div>
    </OpShell>
  );
}
