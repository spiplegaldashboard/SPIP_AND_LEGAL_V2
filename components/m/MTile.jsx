import Link from 'next/link';
import MIcon from './MIcon';
import { badgeOf } from '@/lib/mobileData';

export default function Tile({ m, sum }) {
  const b = badgeOf(sum, m.key);
  return (
    <Link href={m.href} className="mb-tile">
      <span className="mb-orb" style={{ background: `radial-gradient(circle at 30% 25%, ${m.c1}, ${m.c2})`, boxShadow: `0 8px 18px ${m.c2}55` }}>
        <MIcon n={m.ic} size={30} />
        {b.n > 0 && <i className={`mb-dot${b.bad ? ' bad' : ''}`}>{b.n > 99 ? '99+' : b.n}</i>}
      </span>
      <em>{m.label}</em>
    </Link>
  );
}

