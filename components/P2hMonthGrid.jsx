import { Fragment } from 'react';
import Link from 'next/link';
import { tplName } from '@/lib/p2h';

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const SYM = { layak: '✓', catatan: '!', tidak_layak: '✕' };
const LBL = { layak: 'Layak operasi', catatan: 'Layak dengan catatan', tidak_layak: 'Tidak layak operasi' };

// Riwayat P2H per tanggal: baris = unit, kolom = tanggal 1 sampai akhir bulan.
// Sel merah bergaris = sudah P2H tetapi belum disetujui atasan.
export default function P2hMonthGrid({ grid, bln, today }) {
  const [y, m] = bln.split('-').map(Number);
  const { days, units, perDay, lastDay } = grid;
  const dow = (d) => new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const cols = Array.from({ length: days }, (_, i) => i + 1);
  if (!units.length) return <div className="card empty"><p className="muted">Belum ada unit P2H.</p></div>;
  let lastT = null;
  return (
    <div className="pg-wrap">
      <p className="muted small" style={{ margin: '0 0 8px' }}>
        {MONTHS[m - 1]} {y} · {units.length} unit. Ketuk kotak tanggal untuk membuka form P2H.
      </p>
      <div className="pg-legend" aria-label="Keterangan warna">
        <span><i className="pg-c ok">✓</i> Layak, disetujui</span>
        <span><i className="pg-c warn">!</i> Layak dengan catatan, disetujui</span>
        <span><i className="pg-c bad">✕</i> Tidak layak, disetujui</span>
        <span><i className="pg-c wait">•</i> Belum disetujui atasan (merah)</span>
        <span><i className="pg-c none" /> Belum P2H</span>
      </div>
      <div className="tscroll pg-scroll">
        <table className="pg">
          <thead>
            <tr>
              <th className="pg-unit">Unit</th>
              {cols.map((d) => <th key={d} className={`pg-d${dow(d) === 0 ? ' sun' : ''}${bln === today.slice(0, 7) && d === lastDay ? ' now' : ''}`}>{d}</th>)}
              <th className="pg-sum">Hari</th>
              <th className="pg-sum">%</th>
            </tr>
          </thead>
          <tbody>
            {units.map((u) => {
              const head = u.tpl_key !== lastT;
              lastT = u.tpl_key;
              return (
                <Fragment key={u.uid}>
                  {head && <tr key={`h-${u.tpl_key}`} className="pg-grp"><td colSpan={days + 3}>{tplName(u.tpl_key)}</td></tr>}
                  <tr>
                    <th className="pg-unit"><Link href={`/admin/p2h?unit=${u.slug}`}><b>{u.kode}</b></Link><small>{u.lokasi || ''}</small></th>
                    {cols.map((d) => {
                      const c = u.cells[d];
                      const future = d > lastDay;
                      if (!c) return <td key={d} className={`pg-cell${future ? ' fut' : ''}`}><i className="pg-c none" /></td>;
                      const cls = c.appr ? ({ layak: 'ok', catatan: 'warn', tidak_layak: 'bad' }[c.status] || 'ok') : 'wait';
                      const tip = `${u.kode} · ${d}/${m}/${y} · ${LBL[c.status]} · ${c.appr ? 'sudah disetujui atasan' : 'BELUM disetujui atasan'}${c.kali > 1 ? ` · ${c.kali}× P2H` : ''}`;
                      return (
                        <td key={d} className="pg-cell">
                          <Link href={`/admin/p2h/f/${c.lid}`} className={`pg-c ${cls}`} title={tip} aria-label={tip}>{c.appr ? SYM[c.status] : '•'}</Link>
                        </td>
                      );
                    })}
                    <td className="pg-sum"><b>{u.filled}</b>{u.pending ? <small className="pg-pend">{u.pending} belum approve</small> : null}</td>
                    <td className="pg-sum">{u.pct}%</td>
                  </tr>
                </Fragment>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <th className="pg-unit">Unit sudah P2H</th>
              {cols.map((d) => <td key={d} className="pg-tot">{d > lastDay ? '' : perDay[d - 1]}</td>)}
              <td className="pg-sum" colSpan={2} />
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
