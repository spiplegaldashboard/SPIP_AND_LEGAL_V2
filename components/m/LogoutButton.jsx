'use client';

import MIcon from './MIcon';

export default function LogoutButton({ icon = false }) {
  async function logout() {
    try { await fetch('/api/logout', { method: 'POST' }); } catch { /* tetap keluar */ }
    window.location.href = '/login';
  }
  if (icon) {
    return <button type="button" className="mb-circ" onClick={logout} aria-label="Keluar"><MIcon n="out" size={20} /></button>;
  }
  return <button type="button" className="mb-btn danger block" onClick={logout}>Keluar</button>;
}
