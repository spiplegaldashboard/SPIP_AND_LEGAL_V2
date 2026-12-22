'use client';

import { usePathname } from 'next/navigation';
import TabDrop from '@/components/TabDrop';

const OPTS = [
  ['/admin/uji-riksa', 'Uji Riksa', 'Surat uji riksa peralatan'],
  ['/admin/sertifikat', 'Sertifikat Keahlian', 'Sertifikat dan SIO personel'],
];

// Dropdown Legal Compliance: klik, lalu pilih Uji Riksa atau Sertifikat Keahlian.
export default function LegalTabs() {
  const path = usePathname();
  return <TabDrop label="Legal Compliance" items={OPTS.map(([href, label, sub]) => ({ href, label, sub, on: path.startsWith(href) }))} />;
}
