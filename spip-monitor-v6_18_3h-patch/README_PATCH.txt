spip-monitor v6.18.3h (patch): perbaikan dropdown Legal Compliance tidak bisa diklik di komputer
Salin folder app/ dan components/ ke proyek (timpa), lalu build ulang.
- components/AdminNav.jsx: bilah navigasi timbul 4D + tombol "Ajukan Lifting Plan" (/lp) dengan tombol salin link.
- app/admin/recom/page.jsx: unit berstatus scrap dikeluarkan dari populasi dan daftar unit.
- app/admin/riwayat/page.jsx: kolom Item dan Kategori terpisah (dari 18.3f).
- app/globals.css: kumulatif (18.3e + 18.3f + navbar 4D).
