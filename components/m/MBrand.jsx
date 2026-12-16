// Lencana logo KPP Mining, CISS, dan ASTO: tiap logo di kapsul putih sendiri, seperti merek di aplikasi sungguhan.
export default function MBrand({ size = 'md' }) {
  return (
    <div className={`mb-brand mb-brand-${size}`} role="img" aria-label="KPP Mining, CISS, ASTO">
      <span className="mb-bc kpp"><img src="/logos/kpp.png" alt="" /></span>
      <span className="mb-bc ciss"><img src="/logos/ciss.png" alt="" /></span>
      <span className="mb-bc asto"><img src="/logos/asto.png" alt="" /></span>
    </div>
  );
}
