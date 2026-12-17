import { Fragment } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PrintButton from '@/components/PrintButton';
import P2hTabs from '@/components/P2hTabs';
import { db } from '@/lib/db';
import { fmtDate } from '@/lib/format';
import { tplName } from '@/lib/p2h';
import { P2H_STATUS, p2hShown, p2hTemplate } from '@/lib/p2hTemplates';
import P2hApproval from '@/components/P2hApproval';
import PrintHead from '@/components/PrintHead';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Form P2H' };

// Form P2H yang sudah diisi operator, siap dicetak sebagai arsip.
export default async function Page({ params }) {
  const id = Number(params.id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const r = (await db()`
    SELECT l.id, l.tanggal::text AS tgl, l.shift, l.nrp, l.nama, l.meter, l.tpl_key, l.status, l.items, l.catatan,
           l.ttd_operator, l.appr_nrp, l.appr_nama, l.appr_jabatan, l.appr_ttd, l.appr_catatan,
           to_char(l.appr_at AT TIME ZONE 'Asia/Jakarta', 'DD/MM/YYYY HH24:MI') AS appr_waktu, (l.appr_at IS NOT NULL) AS appr,
           to_char(l.created_at AT TIME ZONE 'Asia/Jakarta', 'DD/MM/YYYY HH24:MI') AS dikirim,
           u.slug, u.kode, u.lokasi
      FROM p2h_log l JOIN p2h_unit u ON u.id = l.unit_id WHERE l.id = ${id}`)[0];
  if (!r) notFound();
  const tpl = p2hTemplate(r.tpl_key);
  const S = P2H_STATUS[r.status];
  const shown = p2hShown(r.status, r.appr);
  const items = Array.isArray(r.items) ? r.items : [];
  let lastG = null;
  const lbl = { ok: 'Baik', bad: 'Rusak', na: 'N/A' };

  return (
    <>
      <div className="noprint">
        <P2hTabs />
        <div className="row" style={{ margin: '8px 0' }}>
          <Link className="btn" href={`/admin/p2h?unit=${r.slug}`}>Riwayat unit</Link>
          <PrintButton label="Cetak form" />
          <Link className="btn" href={`/admin/p2h/ubah?id=${r.id}`}>Ubah / hapus (admin)</Link>
        </div>
      </div>
      <article className="card p2h-record">
        <PrintHead title="FORM P2H" sub={`${tplName(r.tpl_key)} · ${r.kode}`} />
        <h1 style={{ marginTop: 0 }}>Form P2H: {tplName(r.tpl_key)}</h1>
        <table className="p2h-meta">
          <tbody>
            <tr><th>Kode unit</th><td>{r.kode}</td><th>Tanggal</th><td>{fmtDate(r.tgl)}</td></tr>
            <tr><th>Lokasi</th><td>{r.lokasi || '–'}</td><th>Shift</th><td>{r.shift}</td></tr>
            <tr><th>Nama operator</th><td>{r.nama}</td><th>NRP</th><td>{r.nrp}</td></tr>
            <tr><th>{tpl && tpl.meter ? tpl.meter : 'HM / jam kerja'}</th><td>{r.meter || '–'}</td><th>Dikirim</th><td>{r.dikirim} WIB</td></tr>
            <tr><th>Dasar</th><td colSpan={3}>{tpl ? tpl.ref : '–'}</td></tr>
          </tbody>
        </table>
        <p style={{ margin: '12px 0' }}>Hasil pemeriksaan: <span className={`pill ${S.cls}`}>{S.label}</span>{' '}
          Approval: <span className={`pill ${shown.cls === 'bad' && !r.appr ? 'bad' : 'ok'}`}>{r.appr ? `Disetujui ${r.appr_nama}` : 'Belum disetujui atasan'}</span></p>
        <div className="tscroll">
          <table className="gt-fit">
            <thead><tr><th className="no">No</th><th className="l">Poin pemeriksaan</th><th>Hasil</th><th className="l">Keterangan</th></tr></thead>
            <tbody>
              {items.map((it, i) => {
                const head = it.g !== lastG;
                lastG = it.g;
                return (
                  <Fragment key={i}>
                    {head && <tr className="p2h-grp"><td colSpan={4}>{it.g}</td></tr>}
                    <tr>
                      <td className="no">{i + 1}</td>
                      <td className="l">{it.t}{it.k ? <> <span className="pill bad">Kritis</span></> : null}</td>
                      <td><span className={`pill ${it.r === 'ok' ? 'ok' : it.r === 'bad' ? 'bad' : ''}`}>{lbl[it.r] || it.r}</span></td>
                      <td className="l">{it.n || '–'}</td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
        {r.catatan ? <p style={{ marginTop: 12 }}><b>Catatan operator:</b> {r.catatan}</p> : null}
        <p className="muted small" style={{ marginTop: 12 }}>Operator menyatakan sudah memeriksa unit secara langsung dan hasil di atas benar.</p>
        <div className="p2h-sign">
          <div><span>Operator</span><i>{r.ttd_operator ? <img src={r.ttd_operator} alt={`Tanda tangan ${r.nama}`} /> : null}</i><b>{r.nama}</b><em>NRP {r.nrp}</em></div>
          <div><span>Disetujui atasan</span><i>{r.appr && r.appr_ttd ? <img src={r.appr_ttd} alt={`Tanda tangan ${r.appr_nama}`} /> : <u className="p2h-wait">Belum disetujui</u>}</i>
            <b>{r.appr ? r.appr_nama : '\u00a0'}</b><em>{r.appr ? `${r.appr_jabatan} · NRP ${r.appr_nrp} · ${r.appr_waktu} WIB` : ''}</em></div>
        </div>
        {r.appr && r.appr_catatan ? <p style={{ marginTop: 12 }}><b>Catatan atasan:</b> {r.appr_catatan}</p> : null}
      </article>
      {!r.appr && <div className="noprint"><P2hApproval id={r.id} backTo={`/admin/p2h/f/${r.id}`} /></div>}
    </>
  );
}
