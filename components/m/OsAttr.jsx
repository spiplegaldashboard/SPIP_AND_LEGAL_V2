// Menandai platform (ios / android) pada <html> sebelum tampil, supaya gaya komponen mengikuti Apple atau Android.
export default function OsAttr() {
  const js = "try{var u=navigator.userAgent||'',d=document.documentElement;d.setAttribute('data-os',/iPhone|iPad|iPod/.test(u)||(/Macintosh/.test(u)&&navigator.maxTouchPoints>1)?'ios':/Android/.test(u)?'android':'other')}catch(e){}";
  return <script dangerouslySetInnerHTML={{ __html: js }} />;
}
