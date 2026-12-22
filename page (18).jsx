import P2hRiwayatView from '@/components/P2hRiwayatView';

export const metadata = { title: 'Riwayat P2H' };

export default function Page({ params, searchParams }) {
  return <P2hRiwayatView searchParams={{ ...(searchParams || {}), u: params.slug }} base="/op" />;
}
