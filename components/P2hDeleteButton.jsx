'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function P2hDeleteButton({ id, label }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function del() {
    if (!window.confirm(`Hapus hasil P2H ${label}? Tindakan ini tidak bisa dibatalkan.`)) return;
    setBusy(true);
    const res = await fetch('/api/admin/p2h-record', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    setBusy(false);
    if (res.ok || res.status === 423) router.refresh();
  }
  return <button type="button" className="btn sm danger" disabled={busy} onClick={del}>Hapus</button>;
}
