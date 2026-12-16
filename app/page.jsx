import { headers, cookies } from 'next/headers';
import { redirect } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default function Home() {
  const ua = headers().get('user-agent') || '';
  const hp = process.env.MOBILE_UI !== 'off' && /Android|iPhone|iPod|Windows Phone|Mobile/i.test(ua) && cookies().get('spip_view')?.value !== 'desktop';
  redirect(hp ? '/m' : '/admin');
}
