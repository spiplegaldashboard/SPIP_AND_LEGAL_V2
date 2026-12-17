import { fmtDate, jakartaToday } from '@/lib/format';

// Kop surat yang hanya tampil saat dicetak: logo KPP Mining, judul form, tanggal cetak.
export default function PrintHead({ title, sub }) {
  return (
    <div className="print-head" aria-hidden="true">
      <img src="/logos/kpp-form.png" alt="" />
      <div className="print-head-t">
        <b>{title}</b>
        {sub ? <span>{sub}</span> : null}
      </div>
      <em>Dicetak {fmtDate(jakartaToday())}</em>
    </div>
  );
}
