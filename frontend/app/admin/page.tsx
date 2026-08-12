'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Nav from '@/components/Nav';
import { api, ApiError, getUser } from '@/lib/api';

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [pending, setPending] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const router = useRouter();

  const load = useCallback(async () => {
    try {
      const [s, p, r] = await Promise.all([
        api('/admin/stats'),
        api('/admin/hospitals?status=PENDING'),
        api('/admin/requests'),
      ]);
      setStats(s);
      setPending(p);
      setRequests(r);
    } catch (err) {
      if (err instanceof ApiError) setMsg({ kind: 'error', text: err.message });
    }
  }, []);

  useEffect(() => {
    const u = getUser();
    if (!u) return void router.push('/login');
    if (u.role !== 'ADMIN') return void router.push('/');
    load();
  }, [load, router]);

  const search = async (e?: React.FormEvent) => {
    e?.preventDefault();
    try {
      setUsers(await api(`/admin/users?q=${encodeURIComponent(q)}`));
    } catch (err) {
      if (err instanceof ApiError) setMsg({ kind: 'error', text: err.message });
    }
  };

  const verify = async (id: string, action: 'APPROVE' | 'REJECT') => {
    try {
      const res = await api<{ message: string }>(`/admin/hospitals/${id}/verify`, {
        method: 'PATCH',
        body: { action },
      });
      setMsg({ kind: 'ok', text: res.message });
      load();
    } catch (err) {
      setMsg({ kind: 'error', text: err instanceof ApiError ? err.message : 'Action failed' });
    }
  };

  const setStatus = async (id: string, isActive: boolean) => {
    try {
      const res = await api<{ message: string }>(`/admin/users/${id}/status`, {
        method: 'PATCH',
        body: { isActive },
      });
      setMsg({ kind: 'ok', text: res.message });
      search();
    } catch (err) {
      setMsg({ kind: 'error', text: err instanceof ApiError ? err.message : 'Action failed' });
    }
  };

  return (
    <>
      <Nav />
      <div className="container fade-in" style={{ paddingTop: 8 }}>
        <h1 className="display" style={{ fontSize: 34 }}>Admin dashboard</h1>
        {msg && <div className={`alert ${msg.kind === 'ok' ? 'alert-ok' : 'alert-error'} mt-2`}>{msg.text}</div>}

        {stats && (
          <div className="stats-row mt-2">
            <div className="stat red">
              <div className="num">{stats.donors}</div>
              <div className="lbl">Active donors</div>
            </div>
            <div className="stat">
              <div className="num">{stats.hospitals}</div>
              <div className="lbl">Hospitals</div>
            </div>
            <div className="stat">
              <div className="num">{stats.openRequests}</div>
              <div className="lbl">Open requests</div>
            </div>
            <div className="stat">
              <div className="num">{stats.totalPledges}</div>
              <div className="lbl">Pledges</div>
            </div>
            <div className="stat">
              <div className="num">{stats.totalDonations}</div>
              <div className="lbl">Donations</div>
            </div>
          </div>
        )}

        {stats && (
          <div className="card mt-2">
            <p className="section-label">Donors by blood type</p>
            <div className="row mt-1" style={{ flexWrap: 'wrap' }}>
              {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((t) => (
                <div key={t} className="row" style={{ gap: 6 }}>
                  <div className="bt-tile" style={{ width: 40, height: 40, fontSize: 14 }}>{t}</div>
                  <strong>{stats.donorsByBloodType?.[t] ?? 0}</strong>
                </div>
              ))}
            </div>
          </div>
        )}

        <h2 className="display mt-4" style={{ fontSize: 24 }}>
          Pending hospital verifications {pending.length > 0 && <span className="badge badge-critical">{pending.length}</span>}
        </h2>
        <div className="mt-2">
          {pending.length === 0 && <div className="card"><p className="muted">Nothing pending. 🎉</p></div>}
          {pending.map((h) => (
            <div className="notif" key={h._id}>
              <div style={{ flex: 1 }}>
                <strong>{h.hospitalName}</strong>
                <p className="muted" style={{ fontSize: 14 }}>{h.name} · {h.email} · {h.phone} · {h.region}</p>
              </div>
              <div className="row">
                <button className="btn btn-primary btn-sm" onClick={() => verify(h._id, 'APPROVE')}>Approve</button>
                <button className="btn btn-outline btn-sm" onClick={() => verify(h._id, 'REJECT')}>Reject</button>
              </div>
            </div>
          ))}
        </div>

        <h2 className="display mt-4" style={{ fontSize: 24 }}>Users</h2>
        <form className="row mt-2" onSubmit={search}>
          <input
            style={{ flex: 1, padding: '12px 16px', border: '2px solid #eadfd8', borderRadius: 12, fontSize: 15 }}
            placeholder="Search by name, e-mail or hospital…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button className="btn btn-primary btn-sm">Search</button>
        </form>
        {users.length > 0 && (
          <div className="card mt-2" style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead>
                <tr><th>Name</th><th>Role</th><th>E-mail</th><th>Region</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u._id}>
                    <td>{u.hospitalName ?? u.name}</td>
                    <td>{u.role}</td>
                    <td>{u.email}</td>
                    <td>{u.region}</td>
                    <td>{u.isActive ? <span className="badge badge-green">Active</span> : <span className="badge badge-routine">Inactive</span>}</td>
                    <td>
                      {u.role !== 'ADMIN' && (
                        <button className="btn btn-outline btn-sm" onClick={() => setStatus(u._id, !u.isActive)}>
                          {u.isActive ? 'Deactivate' : 'Reactivate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <h2 className="display mt-4" style={{ fontSize: 24 }}>All requests</h2>
        <div className="card mt-2" style={{ overflowX: 'auto' }}>
          {requests.length === 0 ? (
            <p className="muted">No requests in the system.</p>
          ) : (
            <table className="table">
              <thead>
                <tr><th>Hospital</th><th>Type</th><th>Units</th><th>Urgency</th><th>Region</th><th>Needed by</th><th>Status</th></tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r._id}>
                    <td>{r.hospitalId?.hospitalName ?? '—'}</td>
                    <td><strong>{r.bloodTypeNeeded}</strong></td>
                    <td>{r.units}</td>
                    <td><span className={`badge badge-${r.urgency.toLowerCase()}`}>{r.urgency}</span></td>
                    <td>{r.region}</td>
                    <td>{new Date(r.neededBy).toLocaleDateString()}</td>
                    <td><span className="badge badge-rose">{r.status.replace('_', ' ')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </>
  );
}
