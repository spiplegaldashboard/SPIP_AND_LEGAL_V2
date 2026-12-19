'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import MIcon from '@/components/m/MIcon';

const TABS = [
  ['/op', 'Beranda', 'home', (p) => p === '/op'],
  ['/op/aplikasi', 'Aplikasi', 'grid', (p) => p.startsWith('/op/aplikasi')],
  ['/op/dashboard', 'Dashboard P2H', 'dash', (p) => p.startsWith('/op/dashboard'), true],
  ['/op/riwayat', 'Riwayat', 'his', (p) => p.startsWith('/op/riwayat')],
  ['/op/temuan', 'Temuan', 'tem', (p) => p.startsWith('/op/temuan')],
];

export default function OpNav() {
  const path = usePathname() || '/op';
  return (
    <nav className="mb-dock" aria-label="Menu operator">
      {TABS.map(([href, label, ic, isOn, mid]) => {
        const on = isOn(path);
        return (
          <Link key={href} href={href} className={`${on ? 'on' : ''}${mid ? ' mid' : ''}`} aria-current={on ? 'page' : undefined}>
            <span className="mb-dock-ic"><MIcon n={ic} size={mid ? 28 : 24} /></span>
            <em>{label}</em>
          </Link>
        );
      })}
    </nav>
  );
}
