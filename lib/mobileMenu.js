// Daftar menu untuk tampilan HP (gaya aplikasi super-app). `ic` = kunci ikon di components/m/MIcon.jsx.
export const MENU = [
  { key: 'sertifikat', label: 'Sertifikat', href: '/m/sertifikat', ic: 'ser', c1: '#fbbf24', c2: '#f59e0b', kw: 'sertifikat sio pop pom rigger keahlian lisensi' },
  { key: 'uji', label: 'Uji Riksa', href: '/m/uji-riksa', ic: 'uji', c1: '#22d3ee', c2: '#0891b2', kw: 'uji riksa peralatan masa berlaku' },
  { key: 'kal', label: 'Kalibrasi', href: '/m/kalibrasi', ic: 'kal', c1: '#a78bfa', c2: '#7c3aed', kw: 'kalibrasi torque alat ukur' },
  { key: 'p2h', label: 'P2H', href: '/m/p2h', ic: 'p2h', c1: '#fb923c', c2: '#ea580c', kw: 'p2h pemeriksaan harian checklist unit' },
  { key: 'p2hr', label: 'Riwayat P2H', href: '/m/p2h/riwayat', ic: 'his', c1: '#fdba74', c2: '#c2410c', kw: 'riwayat p2h kalender harian unit pemeriksaan' },
  { key: 'appr', label: 'Approval', href: '/m/approval', ic: 'ttd', c1: '#f87171', c2: '#b91c1c', kw: 'approval persetujuan atasan tanda tangan p2h lifting ttd' },
  { key: 'rec', label: 'Recom', href: '/m/recom', ic: 'rec', c1: '#4ade80', c2: '#16a34a', kw: 'recom commissioning unit' },
  { key: 'lift', label: 'Lifting', href: '/m/lifting', ic: 'lift', c1: '#fbbf24', c2: '#d97706', kw: 'lifting plan report crane mobile crane angkat' },
  { key: 'insp', label: 'Inspeksi', href: '/m/inspeksi', ic: 'ins', c1: '#f472b6', c2: '#db2777', kw: 'inspeksi checklist aset item' },
  { key: 'tem', label: 'Temuan', href: '/admin/temuan', ic: 'tem', c1: '#f87171', c2: '#dc2626', kw: 'temuan finding', desktop: true },
  { key: 'ach', label: 'Achievement', href: '/admin/achievement', ic: 'ach', c1: '#60a5fa', c2: '#2563eb', kw: 'achievement pencapaian', desktop: true },
  { key: 'dash', label: 'Dashboard', href: '/m/dashboard', ic: 'dash', c1: '#2dd4bf', c2: '#0f766e', kw: 'dashboard ringkasan spip achievement inspeksi' },
  { key: 'his', label: 'Riwayat', href: '/admin/riwayat', ic: 'his', c1: '#c084fc', c2: '#9333ea', kw: 'riwayat inspeksi', desktop: true },
  { key: 'map', label: 'Mapping', href: '/admin/mapping', ic: 'map', c1: '#94a3b8', c2: '#475569', kw: 'mapping aset qr', desktop: true },
  { key: 'xls', label: 'Data & Excel', href: '/admin/import', ic: 'xls', c1: '#34d399', c2: '#059669', kw: 'data excel impor unduh ppt', desktop: true },
];
