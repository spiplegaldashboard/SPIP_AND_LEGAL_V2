'use client';

export default function LogoutButton() {
  async function logout() {
    try { await fetch('/api/logout', { method: 'POST' }); } catch { /* tetap keluar */ }
    window.location.href = '/login';
  }
  return <button type="button" className="mb-btn danger block" onClick={logout}>Keluar</button>;
}
