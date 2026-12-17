import { db } from '@/lib/db';
import Link from 'next/link';
import ImportHub from '@/components/ImportHub';
import ImportClient from '../ImportClient';
import DownloadCenter from '@/components/DownloadCenter';
import { filterOptions } from '@/lib/stats';
import { jakartaToday, fmt } from '@/lib/format';
import ChecklistImport from '@/components/ChecklistImport';
import RecomAction from '@/components/RecomAction';
import KalibrasiSertImport from '@/components/KalibrasiSertImport';
import { KalibrasiExcelImport, P2hExcelImport } from '@/components/KalP2hImport';
import { loadTemplates } from '@/lib/checklistStore';


export default async function ToolsView() {
  const options = await filterOptions();
  const cls = (await loadTemplates({ withHidden: true })).map((t) => ({ k: t.k, n: t.n }));
  const today = jakartaToday();
  const recomAreas = await db()`SELECT DISTINCT area FROM recom_unit WHERE area <> '' ORDER BY area`.then((r) => r.map((x) => x.area)).catch(() => []);
  const kalAlat = await db()`SELECT id, kode, jenis_key, merk, no_seri FROM kalibrasi_alat WHERE is_active ORDER BY kode`.then((r) => r.map((x) => ({ id: Number(x.id), kode: x.kode, jenis_key: x.jenis_key, merk: x.merk, no_seri: x.no_seri }))).catch(() => []);
  const p2hKodes = await db()`SELECT kode FROM p2h_unit WHERE is_active`.then((r) => r.map((x) => x.kode)).catch(() => []);
  const [c] = await db()`
    SELECT COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE is_active)::int AS aktif,
           (SELECT COUNT(*)::int FROM inspections WHERE kind = 'inspeksi') AS inspeksi
      FROM assets`;

  return (
    <>
      <p className="muted">
        {fmt(c.aktif)} aset aktif dari {fmt(c.total)} aset · {fmt(c.inspeksi)} inspeksi tersimpan.
      </p>

      <section className="card" id="pusat-impor">
        <h2>Pusat impor data</h2>
        <p className="muted">Semua data yang bisa dimasukkan lewat Excel ada di sini. Tiap impor menampilkan pratinjau dulu sebelum disimpan, dan data yang sama tidak digandakan.</p>
        <ImportHub items={[
          {
            key: 'aset', label: 'Aset, Mapping, QR', how: 'Impor dari Excel', tpl: '/api/admin/export?type=template',
            desc: 'Pakai ekspor dari dashboard Tableau (tab Mapping Detail Jenis & Lokasi) atau template. Header dikenali otomatis. Setiap aset baru otomatis mendapat link dan QR sendiri.',
            node: <ImportClient />,
          },
          {
            key: 'checklist', label: 'Checklist', how: 'Impor daftar checklist', tpl: '/api/admin/export?type=checklist-template',
            desc: 'Tambah banyak checklist sekaligus atau perbarui poin yang sudah ada. Kolom: Item SPIP, Dasar regulasi / acuan, Poin pemeriksaan (satu per baris), Kata kunci jenis aset.',
            node: <ChecklistImport existing={cls} />,
          },
          { key: 'uji', label: 'Uji riksa', how: 'Tambah / impor / upload PDF', href: '/admin/uji-riksa/tambah', tpl: '/api/admin/export?type=ujiriksa-template' },
          { key: 'sert', label: 'Sertifikat dan SIO', how: 'Tab Sertifikat', href: '/admin/import?tab=sertifikat', extra: '(Excel atau upload PDF)', tplText: 'di tab Sertifikat' },
          { key: 'recom', label: 'Recom', how: 'Impor Excel monitoring recom', href: '/admin/recom/impor', tplText: 'pakai file monitoring recom' },
          {
            key: 'kalibrasi', label: 'Kalibrasi', how: 'Impor Excel alat dan riwayat', tpl: '/api/admin/export?type=kalibrasi-template',
            desc: 'Daftarkan banyak alat sekaligus dan catat riwayat kalibrasinya lewat Excel, atau update dari sertifikat kalibrasi (PDF / foto).',
            node: (
              <>
                <div className="row">
                  <Link className="btn primary" href="/admin/kalibrasi/alat">Kelola alat</Link>
                  <Link className="btn" href="/admin/kalibrasi/tag">Tag peringatan</Link>
                  <Link className="btn" href="/admin/kalibrasi">Lihat data kalibrasi</Link>
                </div>
                <h3 style={{ marginTop: 14 }}>Impor Excel alat dan riwayat kalibrasi</h3>
                <p className="muted small">Tanggal kalibrasi dan berlaku sampai bila diisi akan dicatat sebagai riwayat. Bisa memakai hasil unduhan Excel Kalibrasi.</p>
                <KalibrasiExcelImport alat={kalAlat} />
                <h3 style={{ marginTop: 14 }}>Update dari sertifikat kalibrasi</h3>
                <p className="muted small">Upload sertifikat (PDF atau foto, maks 4 MB). Tanggal kalibrasi dan kadaluarsa dibaca otomatis, lalu dicocokkan ke alat lewat kode di nama file atau nomor seri. Alat yang belum terdaftar dibuat otomatis.</p>
                <KalibrasiSertImport alat={kalAlat} />
              </>
            ),
          },
          {
            key: 'p2h', label: 'Unit P2H', how: 'Impor Excel unit', tpl: '/api/admin/export?type=p2h-template',
            desc: 'Daftarkan unit P2H dan cetak QR untuk operator. Kolom Excel: Kode unit, Jenis alat, Lokasi, Keterangan.',
            node: (
              <>
                <div className="row">
                  <Link className="btn primary" href="/admin/p2h/unit">Unit dan QR P2H</Link>
                  <Link className="btn" href="/admin/p2h">Lihat hasil P2H</Link>
                  <Link className="btn primary" href="/admin/import?tab=p2h">Data P2H: ubah, hapus, impor Excel hasil</Link>
                </div>
                <h3 style={{ marginTop: 14 }}>Impor Excel unit P2H</h3>
                <P2hExcelImport kodes={p2hKodes} />
              </>
            ),
          },
          { key: 'auto', label: 'Dashboard, Achievement, Riwayat, Temuan', info: 'Dihitung otomatis dari data inspeksi, jadi tidak diimpor. Inspeksi lama dapat dimasukkan lewat kolom First / Last Inspection dan Ada Temuan pada impor aset.' },
        ]} />
      </section>

      <DownloadCenter options={options} year={Number(today.slice(0, 4))} today={today} />
    </>
  );
}
