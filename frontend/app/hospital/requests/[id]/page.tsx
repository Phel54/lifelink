'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Nav from '@/components/Nav';
import BackLink from '@/components/BackLink';
import { IconPhone } from '@/components/Icon';
import { api, ApiError, getUser } from '@/lib/api';

export default function RequestDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [req, setReq] = useState<any>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const load = useCallback(async () => {
    try {
      setReq(await api(`/requests/${id}`));
    } catch (err) {
      if (err instanceof ApiError) setMsg({ kind: 'error', text: err.message });
    }
  }, [id]);

  useEffect(() => {
    const u = getUser();
    if (!u) return void router.push('/login');
    load();
  }, [load, router]);

  const toggle = (donorId: string) => {
    setSelected((s) => {
      const next = new Set(s);
      next.has(donorId) ? next.delete(donorId) : next.add(donorId);
      return next;
    });
  };

  const act = async (path: string, body?: any) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await api<{ message: string }>(path, { method: 'PATCH', body });
      setMsg({ kind: 'ok', text: res.message });
      setSelected(new Set());
      load();
    } catch (err) {
      setMsg({ kind: 'error', text: err instanceof ApiError ? err.message : 'Action failed' });
    } finally {
      setBusy(false);
    }
  };

  if (!req) return (<><Nav /><div className="container mt-3 muted">{msg?.text ?? 'Loading…'}</div></>);

  const active = ['OPEN', 'PARTIALLY_PLEDGED'].includes(req.status);

  return (
    <>
      <Nav />
      <BackLink href="/hospital" label="Back to requests" />
      <div className="container fade-in" style={{ paddingTop: 8 }}>
        <Link href="/hospital" style={{ color: 'var(--red)', fontWeight: 800, textDecoration: 'none' }}>‹ All requests</Link>

        <div className="card mt-2">
          <div className="row-between">
            <div className="row">
              <div className={`bt-tile ${req.urgency === 'CRITICAL' ? 'critical' : ''}`} style={{ width: 70, height: 70, fontSize: 24 }}>
                {req.bloodTypeNeeded}
              </div>
              <div>
                <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                  <h1 className="display" style={{ fontSize: 28 }}>{req.units} unit{req.units > 1 ? 's' : ''}</h1>
                  <span className={`badge badge-${req.urgency.toLowerCase()}`}>{req.urgency}</span>
                  <span className="badge badge-rose">{req.status.replace('_', ' ')}</span>
                </div>
                <p className="muted" style={{ fontSize: 14 }}>
                  {req.region} · needed by {new Date(req.neededBy).toLocaleDateString()} · {req.matchCount} donors matched
                </p>
                {req.note && <p className="muted" style={{ fontSize: 13 }}>“{req.note}”</p>}
              </div>
            </div>
            {active && (
              <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => act(`/requests/${req._id}/cancel`)}>
                Cancel request
              </button>
            )}
          </div>
        </div>

        {msg && <div className={`alert ${msg.kind === 'ok' ? 'alert-ok' : 'alert-error'} mt-2`}>{msg.text}</div>}

        <h2 className="display mt-3" style={{ fontSize: 24 }}>Pledged donors ({req.pledges.length})</h2>
        <div className="mt-2 notif-list">
          {req.pledges.length === 0 && (
            <div className="card"><p className="muted">No pledges yet. Matched donors have been notified and can pledge from their dashboard.</p></div>
          )}
          {req.pledges.map((p: any) => (
            <div className="notif" key={p.notificationId}>
              {active && !p.donated && (
                <input
                  type="checkbox"
                  checked={selected.has(p.donor._id)}
                  onChange={() => toggle(p.donor._id)}
                  style={{ width: 20, height: 20, accentColor: 'var(--red)' }}
                />
              )}
              <div className="bt-tile">{p.donor.bloodType}</div>
              <div style={{ flex: 1 }}>
                <strong>{p.donor.name}</strong> {p.donated && <span className="badge badge-green">Donated ✓</span>}
                <p className="muted" style={{ fontSize: 14 }}>
                  <IconPhone size={13} />{' '}
                  {p.donor.phone} · {p.donor.region} · pledged {new Date(p.pledgedAt).toLocaleString()}
                </p>
              </div>
            </div>
          ))}
        </div>

        {active && req.pledges.length > 0 && (
          <div className="card mt-2">
            <p style={{ fontWeight: 700, fontSize: 14 }}>
              Tick the donors who actually donated, then mark the request fulfilled. Their 90-day
              rest period starts automatically.
            </p>
            <button
              className="btn btn-primary mt-2"
              disabled={busy || selected.size === 0}
              onClick={() => act(`/requests/${req._id}/fulfil`, { donatedDonorIds: [...selected] })}
            >
              Mark fulfilled ({selected.size} donation{selected.size === 1 ? '' : 's'})
            </button>
          </div>
        )}

        <p className="disclaimer">
          Contact details are shown only for donors who pledged to this request. Always confirm
          blood type by laboratory test before transfusion.
        </p>
      </div>
    </>
  );
}
