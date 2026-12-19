import P2hRiwayatView from '@/components/P2hRiwayatView';

export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';
export const revalidate = 0;
export const metadata = { title: 'Riwayat P2H' };

// Riwayat P2H satu unit. Terbuka tanpa login seperti form P2H.
export default function Page({ searchParams }) {
  return <P2hRiwayatView searchParams={searchParams || {}} />;
}
