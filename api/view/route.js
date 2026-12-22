import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// Pindah tampilan: ?mode=desktop memakai tampilan komputer, ?mode=hp kembali ke tampilan HP.
export async function GET(req) {
  const mode = req.nextUrl.searchParams.get('mode') === 'desktop' ? 'desktop' : 'hp';
  const url = req.nextUrl.clone();
  url.search = '';
  url.pathname = mode === 'desktop' ? '/admin' : '/m';
  if (mode === 'desktop') url.searchParams.set('full', '1');
  const res = NextResponse.redirect(url);
  res.cookies.set('spip_view', mode, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
  return res;
}
