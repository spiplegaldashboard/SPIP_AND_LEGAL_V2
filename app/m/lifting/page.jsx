import Link from 'next/link';
import MHead from '@/components/m/MHead';
import CopyButton from '@/components/CopyButton';
import TabDrop from '@/components/TabDrop';
import { Chip, Item, Row } from '@/components/m/MList';
import { baseUrl } from '@/lib/url';
import { db } from '@/lib/db';
import { fmtDate } from '@/lib/format';
import { fmtPct, CAT_LABEL, HASIL_LABEL, INSIDEN_LABEL, isApproved } from '@/lib/lifting';

export const metadata = { title: 'Lifting' };
const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

// Lifting Plan dan Lifting Report di HP: daftar ringkas dan tombol buat baru.
export default async function Page({ searchParams }) {
  const t = one(searchParams.t) === 'report' ? 'report' : 'plan';
  let rows = null;
  try { rows = await db().query('SELECT id, no_dok, tanggal::text AS tgl, data FROM lifting_doc WHERE tipe = $1 ORDER BY tanggal DESC, id DESC LIMIT 40', [t]); } catch { rows = null; }
  const label = t === 'plan' ? 'Lifting Plan' : 'Lifting Report';
  return (
    <>
      <MHead title="Lifting" sub="Lifting Plan dan Report mobile crane" />
      <TabDrop className="mbd" label="Lifting" items={[{ href: '/m/lifting?t=plan', label: 'Lifting Plan', on: t === 'plan' }, { href: '/m/lifting?t=report', label: 'Lifting Report', on: t === 'report' }]} />
      <Link href={`/m/lifting/form?t=${t}`} className="mb-btn block">+ Buat {label}</Link>
      <div className="mb-note lp-share">Link form Lifting Plan tersendiri (tanpa login): <b>/lp</b> <CopyButton text={`${baseUrl()}/lp`} label="Salin link" /></div>
      {!rows && <p className="mb-empty">Data belum bisa dimuat.</p>}
      <div className="mb-list">
        {rows && rows.length === 0 && <p className="mb-empty">Belum ada {label}.</p>}
        {rows && rows.map((r) => {
          const d = r.data || {}; const c = d.calc || {};
          return (
            <Item key={r.id} title={r.no_dok} sub={d.pekerjaan || ''} meta={isApproved(d) ? fmtDate(r.tgl) : `${fmtDate(r.tgl)} · belum disetujui`}
              chip={t === 'plan' ? <Chip k={c.cat === 'kritis' ? 'soon' : 'ok'}>{CAT_LABEL[c.cat] || '–'}</Chip> : <Chip k={d.insiden === 'tidak' ? 'ok' : 'exp'}>{INSIDEN_LABEL[d.insiden] || '–'}</Chip>}>
              <Row k="Crane" v={t === 'plan' ? (d.crane || {}).unit : d.crane_unit} />
              {t === 'plan' ? <><Row k="Beban" v={(d.beban || {}).berat_kg ? `${(d.beban || {}).berat_kg} kg` : ''} /><Row k="Pemakaian kapasitas" v={fmtPct(c.util)} /></> : <Row k="Hasil" v={HASIL_LABEL[d.hasil] || ''} />}
              <Row k="Approval" v={isApproved(d) ? `Disetujui ${d.disetujui.nama}` : 'Belum disetujui'} />
              <Link href={`/m/lifting/lihat?id=${r.id}`} className="mb-btn ghost block">{isApproved(d) ? 'Lihat dan cetak' : 'Lihat, approval, dan cetak'}</Link>
            </Item>
          );
        })}
      </div>
    </>
  );
}
