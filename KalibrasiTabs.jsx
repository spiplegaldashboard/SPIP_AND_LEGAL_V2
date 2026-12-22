'use client';

import { usePathname } from 'next/navigation';
import TabDrop from '@/components/TabDrop';

const TABS = [
  ['/admin/kalibrasi', 'Data kalibrasi'],
  ['/admin/kalibrasi/alat', 'Kelola alat'],
  ['/admin/kalibrasi/tag', 'Tag peringatan'],
];

export default function KalibrasiTabs() {
  const path = usePathname();
  return <TabDrop label="Menu kalibrasi" items={TABS.map(([href, label]) => ({ href, label, on: path === href }))} />;
}
