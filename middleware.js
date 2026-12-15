import { NextResponse } from 'next/server';
import { COOKIE, verifyToken } from './lib/auth';

// Melindungi halaman admin dan API admin. Halaman checklist per aset (/i/...) tetap terbuka lewat link.
// Di Wasmer (next-bundle), middleware hanya dijalankan bila alamat cocok dengan matcher, dan pola '/admin/:path*'
// meloloskan '/admin.rsc' tanpa login. Karena itu matcher mencakup semua alamat, lalu alamatnya diperiksa di sini.
function cleanPath(pathname) {
  let p = pathname;
  try {
    p = decodeURIComponent(p);
  } catch {
    // alamat dengan encoding rusak diperiksa apa adanya
  }
  const out = [];
  for (const seg of p.split('/')) {
    if (seg === '..') out.pop();
    else if (seg && seg !== '.') out.push(seg);
  }
  return `/${out.join('/')}`;
}

export async function middleware(req) {
  const path = cleanPath(req.nextUrl.pathname);
  if (!/^\/(api\/)?admin($|[/.])/i.test(path)) return NextResponse.next();

  const ok = await verifyToken(req.cookies.get(COOKIE)?.value);
  if (ok) return NextResponse.next();

  if (/^\/api\//i.test(path)) {
    return NextResponse.json({ error: 'Belum login' }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  url.searchParams.set('next', path.replace(/(\.prefetch)?\.(rsc|json)$/, ''));
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next/static|logos/|vendor/).*)'],
};
