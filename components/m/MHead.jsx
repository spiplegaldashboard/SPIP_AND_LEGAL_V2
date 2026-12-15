import Link from 'next/link';
import MIcon from './MIcon';

export default function MHead({ title, sub, back = '/m' }) {
  return (
    <header className="mb-head">
      <Link href={back} className="mb-back" aria-label="Kembali"><MIcon n="back" size={22} /></Link>
      <div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>
    </header>
  );
}
