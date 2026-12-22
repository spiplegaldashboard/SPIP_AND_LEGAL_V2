import Link from 'next/link';
import MHead from '@/components/m/MHead';
import { Chip } from '@/components/m/MList';
import { loadSertifikat } from '@/lib/sertifikat';
import { loadLatest } from '@/lib/ujiriksa';
import { loadKalibrasi } from '@/lib/kalibrasi';
import { loadRecom } from '@/lib/recom';
import { fmtDate } from '@/lib/format';

export const metadata = { title: 'Info' };
const rank = { exp: 0, belum: 0, soon: 1 };

// Daftar yang perlu perhatian: sudah expired atau akan segera habis, dari semua modul.
export default async function Page() {
  const [sert, uji, kal, rec] = await Promise.all([
    loadSertifikat({ v: 'sert' }).catch(() => null),
    loadLatest({}).catch(() => null),
    loadKalibrasi({}).catch(() => null),
    loadRecom({}).catch(() => null),
  ]);
  const items = [];
  const need = (k) => k === 'exp' || k === 'soon' || k === 'belum';
  (sert ? sert.rows : []).filter((r) => r.latest && need(r.st.key)).forEach((r) => items.push({ m: 'Sertifikat', href: `/m/sertifikat?b=${encodeURIComponent((String(r.bidang || '').trim() || r.jenis_key).toUpperCase())}`, t: r.nama, s: r.bidang || r.jenis_key, k: r.st.key, l: r.st.key === 'soon' ? 'Akan segera habis' : 'Non-aktif', d: r.berlaku_sampai, days: r.st.days }));
  (uji || []).filter((r) => need(r.st.key)).forEach((r) => items.push({ m: 'Uji Riksa', href: '/m/uji-riksa', t: r.kode_unit || r.jenis_alat, s: r.jenis_alat, k: r.st.key, l: r.st.label, d: r.berlaku_sampai, days: r.st.days }));
  (kal ? kal.rows : []).filter((r) => need(r.st.key)).forEach((r) => items.push({ m: 'Kalibrasi', href: '/m/kalibrasi', t: r.kode, s: r.jenis, k: r.st.key, l: r.st.label, d: r.berlaku, days: r.st.days }));
  (rec ? rec.rows : []).filter((r) => need(r.st.key)).forEach((r) => items.push({ m: 'Recom', href: '/m/recom', t: r.kode, s: r.area, k: r.st.key, l: r.st.label, d: r.berlaku_sampai, days: r.st.days }));
  items.sort((a, b) => (rank[a.k] - rank[b.k]) || ((a.days ?? -9999) - (b.days ?? -9999)));
  const shown = items.slice(0, 80);
  return (
    <>
      <MHead title="Info" sub={`${items.length} perlu perhatian`} />
      {shown.length === 0 && <p className="mb-empty">Tidak ada yang perlu perhatian.</p>}
      <div className="mb-list">
        {shown.map((x, i) => (
          <Link key={i} href={x.href} className="mb-info">
            <div><small>{x.m}</small><b>{x.t}</b><small>{x.s}</small></div>
            <div className="mb-item-side"><Chip k={x.k}>{x.l}</Chip>{x.d ? <small>s.d. {fmtDate(x.d)}</small> : null}</div>
          </Link>
        ))}
        {items.length > shown.length && <p className="mb-note">Menampilkan 80 teratas dari {items.length}.</p>}
      </div>
    </>
  );
}
