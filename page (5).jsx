import Link from 'next/link';
import { db } from '@/lib/db';
import { jakartaToday } from '@/lib/format';
import LegalTabs from '@/components/LegalTabs';
import StatusDonut from '@/components/StatusDonut';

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
    ['Uji Riksa', uji, 'unit'],
    ['Sertifikat Keahlian', ser, 'sertifikat'],
  ];
  return (
    <>
      <LegalTabs />
      <h1>Legal Compliance</h1>
      <p className="muted">Klik pilihan di atas untuk membuka Uji Riksa atau Sertifikat Keahlian.</p>
      <div className="leg-cards">
        {cards.map(([name, d, unit]) => (d
          ? <StatusDonut key={name} title={`Status ${name}`} segs={SEGS} head={{ label: 'Semua', total: d.total, v: d.v }} note={`${d.total} ${unit} terdata`} />
          : <div key={name} className="card"><h2>{name}</h2><p className="muted small">Data belum tersedia.</p></div>))}
      </div>
    </>
  );
}
