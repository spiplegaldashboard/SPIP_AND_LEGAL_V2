import Link from 'next/link';
import MIcon from '@/components/m/MIcon';
import MBrand from '@/components/m/MBrand';

export default function OpHead({ title, sub, back }) {
  return (
    <header className="mb-head2">
      <div className="mb-head-top">
        {back ? <Link href={back} className="mb-back" aria-label="Kembali"><MIcon n="back" size={22} /></Link> : <span />}
        <MBrand size="sm" />
      </div>
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </header>
  );
}
