import { db } from '@/lib/db';
import { jakartaToday } from '@/lib/format';
import { loadBoard, loadP2hTemuan } from '@/lib/p2h';

// Aplikasi operator hanya untuk alat angkat.
export const LIFT_KEYS = ['forklift', 'merlo', 'crane-truck', 'overhead-crane'];
export const isLift = (k) => LIFT_KEYS.includes(k);

// Ringkasan P2H hari ini untuk unit alat angkat.
export async function loadOpBoard() {
  const tgl = jakartaToday();
  const { rows } = await loadBoard({ tgl });
  const list = rows.filter((r) => isLift(r.tpl_key));
  const kpi = {
    total: list.length,
    sudah: list.filter((r) => r.status !== 'belum').length,
    belum: list.filter((r) => r.status === 'belum').length,
    layak: list.filter((r) => r.status === 'layak').length,
    catatan: list.filter((r) => r.status === 'catatan').length,
    tidak: list.filter((r) => r.status === 'tidak_layak').length,
    belumAppr: list.filter((r) => r.status !== 'belum' && !r.appr).length,
  };
  return { tgl, rows: list, kpi };
}

export async function loadOpTemuan(st = 'terbuka') {
  const d = await loadP2hTemuan({ st: st === 'semua' ? '' : st });
  const detail = d.detail.filter((r) => isLift(r.tpl_key));
  return { detail, terbuka: detail.filter((r) => r.status !== 'closing').length, kritis: detail.filter((r) => r.status !== 'closing' && r.kritis).length };
}

// Unit alat angkat aktif (untuk daftar pilihan), bisa dicari.
export async function loadOpUnits(q = '') {
  const term = String(q || '').trim().toLowerCase().slice(0, 40);
  const rows = await db().query(
    `SELECT slug, kode, tpl_key, lokasi FROM p2h_unit WHERE is_active AND tpl_key = ANY($1::text[])
        AND ($2 = '' OR lower(kode || ' ' || lokasi || ' ' || keterangan) LIKE '%' || $2 || '%') ORDER BY tpl_key, kode LIMIT 80`,
    [LIFT_KEYS, term]
  );
  return rows;
}
