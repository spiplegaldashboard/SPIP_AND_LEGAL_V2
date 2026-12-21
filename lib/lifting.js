// Lifting Plan dan Lifting Report mobile crane. Fungsi murni (dipakai server dan browser).

export const LIFT_REF = 'Acuan: Permenaker No. 8 Tahun 2020 (K3 Pesawat Angkat dan Pesawat Angkut), KepmenESDM No. 1827 K/30/MEM/2018 (Pedoman Pelaksanaan Kaidah Teknik Pertambangan yang Baik), dan ASME B30.5 (Mobile and Locomotive Cranes). Cocokkan dengan SOP lifting perusahaan.';

// Batas pemakaian kapasitas: di atas 80% dari kapasitas pada radius itu diperlakukan sebagai critical lift.
export const CRITICAL_PCT = 80;
export const WIND_LIMIT = 32; // km/jam, bila manual crane tidak menyebut batas lain

export const PLAN_CHECK = [
  { g: 'Crane dan personel', t: [
    'Crane memiliki surat keterangan uji riksa / SILO yang masih berlaku dan P2H hari ini lulus',
    'Operator memiliki SIO mobile crane sesuai kapasitas dan SIMPER yang masih berlaku',
    'Rigger dan signalman kompeten dan memakai tanda pengenal (rompi khusus)',
    'Load chart sesuai konfigurasi crane tersedia di kabin, indikator LMI / RCI berfungsi',
  ] },
  { g: 'Lokasi dan tanah', t: [
    'Permukaan tanah rata, padat, dan mampu menahan beban outrigger (alas / matras dipasang)',
    'Outrigger terjulur penuh dan crane level',
    'Area kerja dan radius swing dibarikade, orang tidak berkepentingan dijauhkan',
    'Jarak aman dari jaringan listrik, bangunan, dan unit lain terpenuhi; boom bebas dari penghalang',
    'Cuaca aman: angin dalam batas, tidak hujan petir, penerangan cukup',
  ] },
  { g: 'Rigging dan beban', t: [
    'Sling, shackle, dan spreader / lifting beam sesuai SWL, kondisi baik, dan color code periode berjalan',
    'Titik angkat sesuai dan sudut sling tidak kurang dari 45 derajat',
    'Pusat gravitasi beban diperhitungkan, beban distabilkan, tagline tersedia',
  ] },
  { g: 'Prosedur dan darurat', t: [
    'JSA / izin kerja dibuat dan semua personel memahami lifting plan (toolbox meeting)',
    'Komunikasi disepakati (radio / isyarat baku) dan hanya satu signalman yang memberi aba-aba',
    'Rencana darurat dijelaskan (beban jatuh, crane miring, sengatan listrik)',
  ] },
];

export const REPORT_CHECK = [
  'Lifting dilaksanakan sesuai Lifting Plan (konfigurasi crane, radius, dan rigging)',
  'Test lift dilakukan sebelum pengangkatan penuh',
  'Tidak ada orang di bawah beban atau di dalam radius swing selama lifting',
  'Beban tidak melebihi kapasitas pada radius sebenarnya (LMI / RCI tidak alarm)',
  'Alat pengaman crane (LMI / RCI, limit switch, alarm, klakson) berfungsi selama pekerjaan',
  'Tidak terjadi kejadian tidak diinginkan (near miss, insiden, atau kerusakan)',
  'Rigging diperiksa setelah dipakai dan tidak ada kerusakan atau deformasi',
  'Area dirapikan, boom dilipat, dan outrigger ditarik setelah pekerjaan',
];

export const planChecklistFlat = () => PLAN_CHECK.flatMap((g) => g.t.map((t) => ({ g: g.g, t })));

const num = (v) => {
  const n = Number(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
};

// Perhitungan Lifting Plan: total beban terpasang, pemakaian kapasitas pada radius, dan kategori.
export function calcPlan(d) {
  const beban = num(d.beban && d.beban.berat_kg);
  const hook = num(d.beban && d.beban.hook_kg);
  const rig = (Array.isArray(d.rigging) ? d.rigging : []).reduce((t, r) => t + num(r.jumlah || 1) * num(r.berat_kg), 0);
  const total = beban + hook + rig;
  const kap = num(d.crane && d.crane.kapasitas_radius_kg);
  const util = kap > 0 ? (total / kap) * 100 : 0;
  const angin = num(d.kondisi && d.kondisi.angin_kmh);
  const batas = num(d.kondisi && d.kondisi.angin_batas_kmh) || WIND_LIMIT;
  let cat = 'rutin';
  let ok = true;
  const msgs = [];
  if (kap <= 0) { ok = false; msgs.push('Kapasitas pada radius belum diisi.'); }
  else if (util > 100) { ok = false; cat = 'dilarang'; msgs.push('Beban melebihi kapasitas pada radius. Lifting tidak boleh dilakukan; ubah konfigurasi atau pakai crane lebih besar.'); }
  else if (util > CRITICAL_PCT) { cat = 'kritis'; msgs.push(`Pemakaian kapasitas di atas ${CRITICAL_PCT}%: critical lift, wajib persetujuan atasan dan test lift.`); }
  if (angin > batas) { ok = false; msgs.push(`Angin ${angin} km/jam melebihi batas ${batas} km/jam. Tunda lifting.`); }
  const rg = Array.isArray(d.rigging) ? d.rigging : [];
  if (rg.length && rg.some((r) => !(num(r.swl_kg) > 0))) msgs.push('SWL rigging belum lengkap diisi.');
  return { beban, hook, rig, total, kap, util, cat, ok, msgs, angin, batas };
}

export const CAT_LABEL = { rutin: 'Lifting rutin', kritis: 'Critical lift', dilarang: 'Tidak boleh dilaksanakan' };

export const fmtKg = (n) => `${Math.round(num(n) * 10) / 10}`.replace('.', ',');
export const fmtPct = (n) => `${(Math.round(num(n) * 10) / 10).toFixed(1).replace('.', ',')}%`;

export const emptyPlan = () => ({
  pekerjaan: '', lokasi: '', langkah: '',
  crane: { unit: '', merk: '', kapasitas_t: '', no_uji: '', uji_berlaku: '', panjang_boom_m: '', radius_m: '', sudut_boom: '', kapasitas_radius_kg: '', counterweight: '', outrigger: 'Penuh' },
  beban: { nama: '', berat_kg: '', hook_kg: '', dimensi: '', titik_berat: '' },
  rigging: [{ nama: 'Sling', jumlah: '2', swl_kg: '', berat_kg: '' }, { nama: 'Shackle', jumlah: '2', swl_kg: '', berat_kg: '' }],
  kondisi: { angin_kmh: '', angin_batas_kmh: String(WIND_LIMIT), tanah: '', cuaca: 'Cerah' },
  personel: { operator: '', nrp_operator: '', rigger: '', signalman: '', supervisor: '', ap: '' },
  cek: planChecklistFlat().map(() => ''),
  dibuat: { nama: '', jabatan: '', ttd: '' },
  disetujui: { nama: '', jabatan: '', ttd: '' },
});

export const emptyReport = () => ({
  plan_no: '', pekerjaan: '', lokasi: '', crane_unit: '',
  waktu: { mulai: '', selesai: '' },
  aktual: { berat_kg: '', radius_m: '', angin_kmh: '' },
  personel: { operator: '', rigger: '', signalman: '', supervisor: '' },
  hasil: 'sesuai', uraian: '', temuan: '', insiden: 'tidak', tindak_lanjut: '',
  cek: REPORT_CHECK.map(() => ''),
  dibuat: { nama: '', jabatan: '', ttd: '' },
  disetujui: { nama: '', jabatan: '', ttd: '' },
});

export const HASIL_LABEL = { sesuai: 'Selesai sesuai rencana', sesuaikan: 'Selesai dengan penyesuaian', henti: 'Dihentikan / dibatalkan' };
export const INSIDEN_LABEL = { tidak: 'Tidak ada', nearmiss: 'Near miss', insiden: 'Insiden / kerusakan' };

export const isApproved = (d) => Boolean(d && d.disetujui && d.disetujui.ttd);

// Dokumen lifting (plan dan report) yang belum disetujui atasan, terlama dulu.
export async function loadPendingLifting(db, limit = 100) {
  return db.query(`SELECT id, tipe, no_dok, tanggal::text AS tgl, data FROM lifting_doc
    WHERE COALESCE(data->'disetujui'->>'ttd', '') = '' ORDER BY tanggal, id LIMIT ${Number(limit) || 100}`);
}
