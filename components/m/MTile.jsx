import Link from 'next/link';
import MIcon from './MIcon';
import { badgeOf } from '@/lib/mobileData';

// Ubin menu beranda HP: kotak marun berbingkai emas, ikon garis emas, label di bawah.
export default function Tile({ m, sum }) {
  const b = badgeOf(sum, m.key);
  return (
    <Link href={m.href} className="mb-tile">
      <span className="mb-orb">
        <MIcon n={m.ic} size={30} />
        {b.n > 0 && <i className={`mb-dot${b.bad ? ' bad' : ''}`}>{b.n > 99 ? '99+' : b.n}</i>}
      </span>
      <em>{m.label}</em>
    </Link>
  );
}
