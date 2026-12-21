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

const MOBILE_UA = /Android|iPhone|iPod|Windows Phone|Mobile|BlackBerry|Opera Mini/i;

export async function middleware(req) {
  const path = cleanPath(req.nextUrl.pathname);
  if (!/^\/(api\/)?(admin|m)($|[/.])/i.test(path)) return NextResponse.next();

  const ok = await verifyToken(req.cookies.get(COOKIE)?.value);
  if (ok) {
    // HP membuka dashboard lama: arahkan ke tampilan HP, kecuali memilih tampilan komputer.
    if (process.env.MOBILE_UI !== 'off' && path === '/admin' && !req.nextUrl.searchParams.has('full') && MOBILE_UA.test(req.headers.get('user-agent') || '') && req.cookies.get('spip_view')?.value !== 'desktop') {
      const to = req.nextUrl.clone();
      to.pathname = '/m';
      to.search = '';
      return NextResponse.redirect(to);
    }
    // HP membuka daftar atau form Lifting versi komputer: arahkan ke versi HP.
    if (process.env.MOBILE_UI !== 'off' && /^\/admin\/lifting(\/form)?$/i.test(path) && !req.nextUrl.searchParams.has('full') && !req.nextUrl.searchParams.has('id') && MOBILE_UA.test(req.headers.get('user-agent') || '') && req.cookies.get('spip_view')?.value !== 'desktop') {
      const to = req.nextUrl.clone();
      to.pathname = path.replace(/^\/admin/i, '/m');
      return NextResponse.redirect(to);
    }
    // HP membuka cetak Lifting versi komputer: arahkan ke tampilan HP (kartu rapi, cetak tetap 1 lembar).
    if (process.env.MOBILE_UI !== 'off' && /^\/admin\/lifting\/cetak$/i.test(path) && req.nextUrl.searchParams.get('id') && !req.nextUrl.searchParams.has('full') && MOBILE_UA.test(req.headers.get('user-agent') || '') && req.cookies.get('spip_view')?.value !== 'desktop') {
      const to = req.nextUrl.clone();
      to.pathname = '/m/lifting/lihat';
      to.search = `?id=${encodeURIComponent(req.nextUrl.searchParams.get('id'))}`;
      return NextResponse.redirect(to);
    }
    return NextResponse.next();
  }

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
