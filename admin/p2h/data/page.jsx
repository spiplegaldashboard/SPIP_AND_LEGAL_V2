import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

// Data P2H (ubah, hapus, Excel) dipindah ke menu Data & Excel.
export default function Page() {
  redirect('/admin/import?tab=p2h');
}
