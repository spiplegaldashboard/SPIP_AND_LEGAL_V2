spip-monitor v6.18.3j (patch)
Salin folder app/ dan components/ ke proyek (timpa), lalu build ulang. Tidak ada migrasi database.
- app/admin/page.jsx dan components/DetailDonut.jsx: Dashboard Summary, diagram bulat di samping diagram batang, tabel Detail Jenis di bawah keduanya selebar penuh.
- components/AdminNav.jsx: dropdown Legal Compliance dirender di body (z-index 300) agar bisa diklik; navbar 4D dan link Ajukan Lifting Plan.
- app/admin/recom/page.jsx: unit scrap dikeluarkan dari populasi dan daftar.
- app/admin/riwayat/page.jsx: kolom Item dan Kategori terpisah.
- app/globals.css: kumulatif.
