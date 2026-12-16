'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import MIcon from './MIcon';

const TABS = [
  ['/m', 'Beranda', 'home', (p) => p === '/m'],
  ['/m/aplikasi', 'Aplikasi', 'grid', (p) => p.startsWith('/m/aplikasi')],
  ['/m/p2h', 'Scan P2H', 'scan', (p) => p.startsWith('/m/p2h'), true],
  ['/m/dashboard', 'Dashboard', 'dash', (p) => p.startsWith('/m/dashboard')],
  ['/m/info', 'Info', 'bell', (p) => p.startsWith('/m/info')],
];

export default function MBottomNav() {
  const path = usePathname() || '/m';
  return (
    <nav className="mb-dock" aria-label="Menu utama">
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
