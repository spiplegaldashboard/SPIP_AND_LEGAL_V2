'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  ['/admin/legal', 'Legal Compliance'],
  ['/admin/uji-riksa', 'Uji Riksa'],
  ['/admin/sertifikat', 'Sertifikat Keahlian'],
];

// Sub-menu Legal Compliance: halaman pilihan, Uji Riksa, dan Sertifikat Keahlian.
export default function LegalTabs() {
  const path = usePathname();
  return (
    <nav className="p2h-tabs noprint" aria-label="Menu Legal Compliance">
      {TABS.map(([href, label]) => {
        const on = href === '/admin/legal' ? path === href : path.startsWith(href);
        return <Link key={href} href={href} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>{label}</Link>;
      })}
    </nav>
  );
}
