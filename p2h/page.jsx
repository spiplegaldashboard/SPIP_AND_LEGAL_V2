import Link from 'next/link';
import { headers, cookies } from 'next/headers';
import { isPhone } from '@/lib/device';
import { FormTop } from '@/components/m/MFormBits';
import Logos from '@/components/Logos';
import P2hScanner from '@/components/P2hScanner';
import { db } from '@/lib/db';
import { termCond, tplName } from '@/lib/p2h';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'P2H operator' };

const one = (v) => (Array.isArray(v) ? v[0] : v) || '';

// Halaman awal P2H untuk operator: scan QR unit atau cari unit lalu isi form P2H.
export default async function Page({ searchParams }) {
  const q = one((searchParams || {}).q).trim().slice(0, 40);
  const params = [];
  const cond = ['u.is_active'];
  q.toLowerCase().split(/\s+/).filter(Boolean).slice(0, 4).forEach((t) => cond.push(termCond(params, t, "u.kode || ' ' || u.lokasi || ' ' || u.keterangan")));
  let units = [];
  let total = 0;
  try {
    const r = await db().query(`SELECT u.slug, u.kode, u.tpl_key, u.lokasi FROM p2h_unit u WHERE ${cond.join(' AND ')} ORDER BY u.tpl_key, u.kode LIMIT 30`, params);
    units = r;
    total = (await db().query(`SELECT count(*)::int AS n FROM p2h_unit u WHERE ${cond.join(' AND ')}`, params))[0].n;
  } catch {
    units = [];
  }

  if (isPhone(headers(), cookies())) {
    const groups = new Map();
    units.forEach((u) => { const a = groups.get(u.tpl_key) || []; a.push(u); groups.set(u.tpl_key, a); });
    return (
      <div className="mb mbf">
        <FormTop fallback="/m" />
        <div className="mbf-body">
          <header className="mbf-hero">
            <p className="mbf-kode"><span>Operator</span><b>P2H</b></p>
            <h1>Pemeriksaan dan Perawatan Harian</h1>
            <p className="mbf-loc">Lakukan P2H sebelum unit dioperasikan setiap shift.</p>
          </header>
          <P2hScanner mb />
          <form method="get" className="mb-search solo">
            <input type="search" name="q" defaultValue={q} placeholder="Cari kode unit, lokasi, atau jenis alat" aria-label="Cari unit" maxLength={40} />
          </form>
          {units.length === 0 && <p className="mb-empty">{q ? 'Unit tidak ditemukan.' : 'Belum ada unit terdaftar. Hubungi admin.'}</p>}
          {[...groups.entries()].map(([k, arr]) => (
            <section key={k} className="mb-card">
              <h2 className="mb-h">{tplName(k)} <small>{arr.length} unit</small></h2>
              <div className="mb-pills">
                {arr.map((u) => <Link key={u.slug} href={`/p2h/${u.slug}`} className="mb-pill"><b>{u.kode}</b>{u.lokasi ? <small>{u.lokasi}</small> : null}</Link>)}
              </div>
            </section>
          ))}
          {total > units.length && <p className="mb-note">Menampilkan {units.length} dari {total} unit. Persempit pencarian.</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="ck-page kat-peralatan">
      <header className="ck-hero">
        <div className="ck-wrap">
          <Logos size="sm" />
          <p className="ck-eyebrow">Monitoring SPIP &amp; Legal Compliance · P2H operator</p>
          <h1 className="ck-title">Pemeriksaan dan Perawatan Harian (P2H)</h1>
          <p className="ck-loc">Lakukan P2H sebelum unit dioperasikan setiap shift.</p>
        </div>
      </header>
      <main className="ck-wrap ck-main">
        <P2hScanner />
        <section className="ck-card">
          <h2 className="ck-h2">Cari unit</h2>
          <form method="get" className="p2h-kode">
            <label className="ck-field">
              <span>Kode, lokasi atau jenis alat</span>
              <input type="search" name="q" defaultValue={q} placeholder="mis. forklift, FL-01, workshop" maxLength={40} />
            </label>
            <button className="ck-btn ghost">Cari</button>
          </form>
          {units.length ? (
            <ul className="p2h-units">
              {units.map((u) => (
                <li key={u.slug}>
                  <Link href={`/p2h/${u.slug}`}>
                    <b>{u.kode}</b>
                    <span>{tplName(u.tpl_key)}{u.lokasi ? ` · ${u.lokasi}` : ''}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted small">{q ? 'Unit tidak ditemukan.' : 'Belum ada unit terdaftar. Hubungi admin.'}</p>
          )}
          {total > units.length && <p className="muted small">Menampilkan {units.length} dari {total} unit. Persempit pencarian.</p>}
        </section>
      </main>
    </div>
  );
}
