import Link from 'next/link';
import MIcon from './MIcon';
import MBrand from './MBrand';

export default function MHead({ title, sub, back = '/m' }) {
  return (
    <header className="mb-head2">
      <div className="mb-head-top">
        <Link href={back} className="mb-back" aria-label="Kembali"><MIcon n="back" size={22} /></Link>
        <MBrand size="sm" />
      </div>
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </header>
  );
}
