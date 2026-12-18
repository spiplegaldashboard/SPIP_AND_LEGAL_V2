'use client';

import { usePathname } from 'next/navigation';
import TabDrop from '@/components/TabDrop';

const TABS = [
  ['/admin/p2h', 'Hasil P2H unit'],
  ['/admin/p2h/temuan', 'Temuan P2H'],
  ['/admin/p2h/unit', 'Unit dan QR P2H'],
];

// Dropdown modul P2H di halaman admin.
export default function P2hTabs() {
  const path = usePathname();
  const items = TABS.filter(([href]) => href !== '/admin/p2h/unit' || path === href).map(([href, label]) => ({ href, label, on: path === href }));
  items.push({ href: '/p2h', label: 'Halaman operator ↗', ext: true });
  return <TabDrop label="Menu P2H" items={items} />;
}
