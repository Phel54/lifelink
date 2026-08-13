'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Nav from '@/components/Nav';
import BackLink from '@/components/BackLink';
import { api, ApiError, getUser } from '@/lib/api';

const VERIFICATION_BADGE: Record<string, string> = {
  APPROVED: 'badge-green',
  PENDING: 'badge-urgent',
  REJECTED: 'badge-routine',
};

export default function AdminHospitalDetail() {
  const [data, setData] = useState<any>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = params?.id;

  const load = useCallback(async () => {
    try {
      setData(await api(`/admin/hospitals/${id}`));
    } catch (err) {
      setMsg({ kind: 'error', text: err instanceof ApiError ? err.message : 'Could not load hospital' });
    }
  }, [id]);

  useEffect(() => {
    const u = getUser();
    if (!u) return void router.push('/login');
    if (u.role !== 'ADMIN') return void router.push('/');
    load();
  }, [load, router]);

  const verify = async (action: 'APPROVE' | 'REJECT') => {
    setBusy(true);
    try {
      const res = await api<{ message: string }>(`/admin/hospitals/${id}/verify`, {
        method: 'PATCH',
        body: { action },
      });
      setMsg({ kind: 'ok', text: res.message });
      load();
    } catch (err) {
      setMsg({ kind: 'error', text: err instanceof ApiError ? err.message : 'Action failed' });
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return (
      <>
        <Nav />
        <BackLink href="/admin" label="Back to admin" />
        <div className="container mt-3">
          {msg ? <div className="alert alert-error">{msg.text}</div> : <p className="muted">Loading…</p>}
        </div>
      </>
    );
  }

  const h = data.hospital;
  const s = data.stats;

  return (
    <>
      <Nav />
      <BackLink href="/admin" label="Back to admin" />
      <div className="container fade-in" style={{ paddingTop: 8 }}>
        <div className="row-between">
          <div>
            <p className="section-label">Hospital</p>
            <h1 className="display" style={{ fontSize: 34 }}>{h.hospitalName}</h1>
          </div>
          <span className={`badge ${VERIFICATION_BADGE[h.verification] ?? 'badge-routine'}`}>
            {h.verification}
          </span>
        </div>

        {msg && <div className={`alert ${msg.kind === 'ok' ? 'alert-ok' : 'alert-error'} mt-2`}>{msg.text}</div>}

        {h.verification === 'PENDING' && (
          <div className="card mt-2">
            <div className="row-between">
              <p style={{ fontWeight: 700 }}>
                This hospital is awaiting verification. It cannot post blood requests until approved.
              </p>
              <div className="row">
                <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => verify('APPROVE')}>
                  Approve
                </button>
                <button className="btn btn-outline btn-sm" disabled={busy} onClick={() => verify('REJECT')}>
                  Reject
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="stats-row mt-2">
          <div className="stat red">
            <div className="num">{s.totalRequests}</div>
            <div className="lbl">Requests posted</div>
          </div>
          <div className="stat">
            <div className="num">{s.openRequests}</div>
            <div className="lbl">Currently open</div>
          </div>
          <div className="stat">
            <div className="num">{s.pledges}</div>
            <div className="lbl">Pledges received</div>
          </div>
          <div className="stat">
            <div className="num">{s.donations}</div>
            <div className="lbl">Donations recorded</div>
          </div>
        </div>

        <h2 className="display mt-4" style={{ fontSize: 24 }}>Details</h2>
        <div className="card mt-2">
          <dl className="dl">
            <dt>Hospital name</dt>
            <dd>{h.hospitalName}</dd>
            <dt>Contact person</dt>
            <dd>{h.name}</dd>
            <dt>E-mail</dt>
            <dd>{h.email}</dd>
            <dt>Phone</dt>
            <dd>{h.phone}</dd>
            <dt>Region</dt>
            <dd>{h.region}</dd>
            <dt>Verification</dt>
            <dd>{h.verification}</dd>
            <dt>Account status</dt>
            <dd>{h.isActive ? 'Active' : 'Deactivated'}</dd>
            <dt>Registered</dt>
            <dd>{h.createdAt ? new Date(h.createdAt).toLocaleString() : 'Unknown'}</dd>
          </dl>
        </div>

        <h2 className="display mt-4" style={{ fontSize: 24 }}>Requests from this hospital</h2>
        <div className="card mt-2 table-wrap">
          {data.requests.length === 0 ? (
            <p className="muted">This hospital has not posted any requests yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Posted</th><th>Type</th><th>Units</th><th>Urgency</th>
                  <th>Region</th><th>Needed by</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.requests.map((r: any) => (
                  <tr key={r._id}>
                    <td>{r.createdAt ? new Date(r.createdAt).toLocaleDateString() : '–'}</td>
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
