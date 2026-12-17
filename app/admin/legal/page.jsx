import Link from 'next/link';
import { db } from '@/lib/db';
import { jakartaToday } from '@/lib/format';
import LegalTabs from '@/components/LegalTabs';
import StatusBars from '@/components/StatusBars';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Legal Compliance' };

const SEGS = [
  { key: 'ok', label: 'Aktif', color: '#0d9488' },
  { key: 'soon', label: 'Akan segera habis (90 hari)', color: '#f59e0b' },
  { key: 'exp', label: 'Kedaluwarsa', color: '#dc2626' },
];

async function tally(sqlText) {
  const today = jakartaToday();
  try {
    const rows = await db().query(sqlText);
    const t = new Date(`${today}T00:00:00Z`).getTime();
    const v = { ok: 0, soon: 0, exp: 0 };
    rows.forEach((r) => {
      const days = Math.round((new Date(`${String(r.d).slice(0, 10)}T00:00:00Z`).getTime() - t) / 864e5);
      if (days < 0) v.exp += 1; else if (days <= 90) v.soon += 1; else v.ok += 1;
    });
    return { total: rows.length, v };
  } catch {
    return null;
  }
}

// Halaman pilihan Legal Compliance: Uji Riksa dan Sertifikat Keahlian.
export default async function Page() {
  const [uji, ser] = await Promise.all([
    tally('SELECT DISTINCT ON (unit_key) berlaku_sampai::text AS d FROM uji_riksa ORDER BY unit_key, berlaku_sampai DESC'),
    tally('SELECT DISTINCT ON (person_key, jenis_key, bidang) berlaku_sampai::text AS d FROM sertifikat_ahli ORDER BY person_key, jenis_key, bidang, berlaku_sampai DESC'),
  ]);
  const cards = [
    ['/admin/uji-riksa', 'Uji Riksa', 'Surat keterangan uji riksa dan sertifikasi peralatan (pesawat angkat, bejana tekan, dll).', uji, 'unit', '#0891b2'],
    ['/admin/sertifikat', 'Sertifikat Keahlian', 'Sertifikat keahlian dan SIO personel (operator, rigger, mekanik, dll).', ser, 'sertifikat', '#db2777'],
  ];
  return (
    <>
      <LegalTabs />
      <h1>Legal Compliance</h1>
      <p className="muted">Pilih bagian yang ingin dibuka.</p>
      <div className="lg-cards">
        {cards.map(([href, name, desc, d, unit, color]) => (
          <Link key={href} href={href} className="card lg-card" style={{ '--tc': color }}>
            <h2>{name}</h2>
            <p className="muted">{desc}</p>
            {d ? <StatusBars title={`Status ${name}`} segs={SEGS} head={{ label: 'Semua', total: d.total, v: d.v }} note={`${d.total} ${unit} terdata`} /> : <p className="muted small">Data belum tersedia.</p>}
            <span className="btn primary">Buka {name}</span>
          </Link>
        ))}
      </div>
    </>
  );
}
