'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Nav from '@/components/Nav';
import BackLink from '@/components/BackLink';
import { api, ApiError, BLOOD_TYPES, getUser, REGIONS } from '@/lib/api';

export default function HospitalDashboard() {
  const [requests, setRequests] = useState<any[]>([]);
  const [me, setMe] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    bloodTypeNeeded: 'O+',
    units: 1,
    urgency: 'URGENT',
    region: '',
    neededBy: '',
    note: '',
  });
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const load = useCallback(async () => {
    try {
      const [meRes, reqRes] = await Promise.all([api('/users/me'), api('/requests/mine')]);
      setMe(meRes);
      setRequests(reqRes);
    } catch (err) {
      if (err instanceof ApiError) setMsg({ kind: 'error', text: err.message });
    }
  }, []);

  useEffect(() => {
    const u = getUser();
    if (!u) return void router.push('/login');
    if (u.role !== 'HOSPITAL') return void router.push('/');
    load();
  }, [load, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const body: any = { ...form, units: Number(form.units) };
      if (!body.region) delete body.region;
      if (!body.note) delete body.note;
      const res = await api<{ matchCount: number; hint?: string }>('/requests', {
        method: 'POST',
        body,
      });
      setMsg({
        kind: res.matchCount > 0 ? 'ok' : 'info',
        text:
          res.matchCount > 0
            ? `Request posted — ${res.matchCount} compatible donor${res.matchCount > 1 ? 's' : ''} notified.`
            : res.hint ?? 'Request posted, but no eligible donors matched in this region.',
      });
      setShowForm(false);
      setForm({ bloodTypeNeeded: 'O+', units: 1, urgency: 'URGENT', region: '', neededBy: '', note: '' });
      load();
    } catch (err) {
      setMsg({ kind: 'error', text: err instanceof ApiError ? err.message : 'Failed to post request' });
    } finally {
      setBusy(false);
    }
  };

  const verified = me?.verification === 'APPROVED';

  return (
    <>
      <Nav />
      <BackLink fallback="/" />
      <div className="container fade-in" style={{ paddingTop: 8 }}>
        <div className="row-between">
          <h1 className="display" style={{ fontSize: 34 }}>{me?.hospitalName ?? 'Hospital'}</h1>
          {verified && (
            <button className="btn btn-primary" onClick={() => setShowForm((s) => !s)}>
              {showForm ? 'Close' : '+ New blood request'}
            </button>
          )}
        </div>

        {me && !verified && (
          <div className="alert alert-info mt-2">
            {me.verification === 'PENDING'
              ? 'Your hospital is awaiting admin verification. You can post requests once approved.'
              : 'Your hospital registration was rejected. Contact the administrator.'}
          </div>
        )}
        {msg && <div className={`alert alert-${msg.kind === 'info' ? 'info' : msg.kind === 'ok' ? 'ok' : 'error'} mt-2`}>{msg.text}</div>}

        {showForm && (
          <div className="card mt-2 fade-in">
            <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: 12 }}>New blood request</h3>
            <form onSubmit={submit}>
              <div className="grid-2">
                <div className="field">
                  <label>Blood type needed</label>
                  <select value={form.bloodTypeNeeded} onChange={(e) => setForm((f) => ({ ...f, bloodTypeNeeded: e.target.value }))}>
                    {BLOOD_TYPES.map((t) => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Units (1–20)</label>
                  <input type="number" min={1} max={20} value={form.units} onChange={(e) => setForm((f) => ({ ...f, units: Number(e.target.value) }))} required />
                </div>
                <div className="field">
                  <label>Urgency</label>
                  <select value={form.urgency} onChange={(e) => setForm((f) => ({ ...f, urgency: e.target.value }))}>
                    <option value="CRITICAL">Critical</option>
                    <option value="URGENT">Urgent</option>
                    <option value="ROUTINE">Routine</option>
                  </select>
                </div>
                <div className="field">
                  <label>Needed by</label>
                  <input type="date" value={form.neededBy} onChange={(e) => setForm((f) => ({ ...f, neededBy: e.target.value }))} required />
                </div>
                <div className="field">
                  <label>Region (defaults to yours)</label>
                  <select value={form.region} onChange={(e) => setForm((f) => ({ ...f, region: e.target.value }))}>
                    <option value="">{me?.region} (default)</option>
                    {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label>Note (optional)</label>
                  <input value={form.note} maxLength={500} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} placeholder="e.g. surgery scheduled Friday morning" />
                </div>
              </div>
              <button className="btn btn-primary" disabled={busy}>{busy ? 'Posting…' : 'Post request'}</button>
            </form>
          </div>
        )}

        <h2 className="display mt-4" style={{ fontSize: 26 }}>Your requests</h2>
        <div className="mt-2 notif-list">
          {requests.length === 0 && <div className="card"><p className="muted">No requests yet.</p></div>}
          {requests.map((r) => (
            <Link key={r._id} href={`/hospital/requests/${r._id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
              <div className="notif" style={{ cursor: 'pointer' }}>
                <div className={`bt-tile ${r.urgency === 'CRITICAL' ? 'critical' : ''}`}>{r.bloodTypeNeeded}</div>
                <div style={{ flex: 1 }}>
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <strong>{r.units} unit{r.units > 1 ? 's' : ''}</strong>
                    <span className={`badge badge-${r.urgency.toLowerCase()}`}>{r.urgency}</span>
                    <span className="badge badge-rose">{r.status.replace('_', ' ')}</span>
                  </div>
                  <p className="muted" style={{ fontSize: 14 }}>
                    {r.region} · needed by {new Date(r.neededBy).toLocaleDateString()} · {r.matchCount} matched · {r.pledgeCount} pledged
                  </p>
                </div>
                <span style={{ fontWeight: 800, color: 'var(--red)' }}>›</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
