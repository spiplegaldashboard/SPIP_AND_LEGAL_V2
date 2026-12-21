import OsAttr from '@/components/m/OsAttr';
import OpNav from './OpNav';

// Kerangka halaman utama aplikasi operator: latar tema HP dan menu bawah.
export default function OpShell({ children }) {
  return (
    <div className="mb">
      <OsAttr />
      <div className="mb-body">{children}</div>
      <OpNav />
    </div>
  );
}
