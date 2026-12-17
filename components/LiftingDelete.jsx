'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LiftingDelete({ id, label, back }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function del() {
    if (!window.confirm(`Hapus ${label}? Tindakan ini tidak bisa dibatalkan.`)) return;
    setBusy(true);
    const res = await fetch('/api/admin/lifting', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
    setBusy(false);
    if (res.ok) { if (back) router.push(back); else router.refresh(); } else if (res.status === 423) router.refresh();
  }
  return <button type="button" className="btn sm danger" disabled={busy} onClick={del}>Hapus</button>;
}
