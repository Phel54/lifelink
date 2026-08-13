'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Nav from '@/components/Nav';
import BackLink from '@/components/BackLink';
import DonorCard from '@/components/DonorCard';
import { IconClock } from '@/components/Icon';
import { api, ApiError, getUser } from '@/lib/api';

interface Eligibility {
  eligible: boolean;
  reason: string;
  restingUntil?: string;
}

export default function DonorDashboard() {
  const [me, setMe] = useState<any>(null);
  const [inbox, setInbox] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const router = useRouter();

  const load = useCallback(async () => {
    try {
      const [meRes, inboxRes, histRes] = await Promise.all([
        api('/users/me'),
        api('/notifications/me'),
        api('/users/me/donations'),
      ]);
      setMe(meRes);
      setInbox(inboxRes);
      setHistory(histRes);
    } catch (err) {
      if (err instanceof ApiError) setMsg({ kind: 'error', text: err.message });
    }
  }, []);

  useEffect(() => {
    const u = getUser();
    if (!u) return void router.push('/login');
    if (u.role !== 'DONOR') return void router.push('/');
    load();
  }, [load, router]);

  const toggleAvailability = async () => {
    try {
      const updated = await api('/users/me', {
        method: 'PATCH',
        body: { available: !me.available },
      });
      setMe(updated);
    } catch (err) {
      if (err instanceof ApiError) setMsg({ kind: 'error', text: err.message });
    }
  };

  const respond = async (id: string, action: 'PLEDGE' | 'DECLINE') => {
    try {
      const res = await api<{ message: string }>(`/notifications/${id}/respond`, {
        method: 'PATCH',
        body: { action },
      });
      setMsg({ kind: 'ok', text: res.message });
      load();
    } catch (err) {
      if (err instanceof ApiError) setMsg({ kind: 'error', text: err.message });
    }
  };

  if (!me) return (<><Nav /><BackLink fallback="/" /><div className="container mt-3 muted">Loading…</div></>);

  const el: Eligibility = me.eligibility ?? { eligible: false, reason: 'UNKNOWN' };

  return (
    <>
      <Nav />
      <BackLink fallback="/" />
      <div className="container fade-in" style={{ paddingTop: 8 }}>
        <h1 className="display" style={{ fontSize: 36 }}>Hi {me.name.split(' ')[0]}</h1>

        {msg && <div className={`alert ${msg.kind === 'ok' ? 'alert-ok' : 'alert-error'} mt-2`}>{msg.text}</div>}

        <div className="card mt-2">
          <div className="row-between">
            <div className="row">
              <div className="bt-tile">{me.bloodType}</div>
              <div>
                {el.eligible ? (
                  <span className="badge badge-green">
                    <span className="pulse-dot" />
                    Eligible to donate
                  </span>
                ) : el.reason === 'RESTING' ? (
                  <>
                    <span className="badge badge-rose">
                      <IconClock size={13} />
                      Resting until {new Date(el.restingUntil!).toLocaleDateString()}
                    </span>
                    <div className="rest-bar" style={{ width: 180 }}>
                      <span
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(
                              0,
                              100 -
                                ((new Date(el.restingUntil!).getTime() - Date.now()) /
                                  (90 * 86400000)) *
                                  100,
                            ),
                          )}%`,
                        }}
                      />
                    </div>
                  </>
                ) : (
                  <span className="badge badge-routine">Unavailable</span>
                )}
                <p className="muted mt-1" style={{ fontSize: 14 }}>
                  {me.region} · {me.email}
                </p>
              </div>
            </div>
            <label className="row" style={{ gap: 10, cursor: 'pointer' }}>
              <span style={{ fontWeight: 800, fontSize: 14 }}>Available</span>
              <span className="toggle">
                <input type="checkbox" checked={!!me.available} onChange={toggleAvailability} />
                <span className="slider" />
              </span>
            </label>
          </div>
        </div>

        <h2 className="display mt-4" style={{ fontSize: 26 }}>Your donor card</h2>
        <p className="muted mt-1" style={{ fontSize: 14 }}>
          Save it to your phone so your blood type is on hand in an emergency.
        </p>
        <div className="mt-2">
          <DonorCard
            data={{
              name: me.name,
              bloodType: me.bloodType,
              region: me.region,
              id: me._id ?? me.id ?? '',
              status: el.eligible ? 'ELIGIBLE' : el.reason === 'RESTING' ? 'RESTING' : 'UNAVAILABLE',
              memberSince: me.createdAt ? new Date(me.createdAt).getFullYear().toString() : undefined,
            }}
          />
        </div>

        <h2 className="display mt-4" style={{ fontSize: 26 }}>
          Notifications {inbox.length > 0 && <span className="badge badge-critical">{inbox.filter((n) => n.status === 'PENDING').length} new</span>}
        </h2>
        <div className="mt-2 notif-list">
          {inbox.length === 0 && (
            <div className="card" style={{ textAlign: 'center' }}>
              <div className="droplet-wrap" style={{ transform: 'scale(0.5)', margin: '-20px auto -30px' }}>
                <div className="droplet" />
              </div>
              <p className="muted">No requests right now. We&apos;ll notify you when your blood type is needed nearby.</p>
            </div>
          )}
          {inbox.map((n) => {
            const req = n.requestId;
            return (
              <div className="notif" key={n._id}>
                <div className={`bt-tile ${req.urgency === 'CRITICAL' ? 'critical' : ''}`}>{req.bloodTypeNeeded}</div>
                <div style={{ flex: 1 }}>
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <strong>{req.hospitalId?.hospitalName ?? 'Hospital'}</strong>
                    <span className={`badge badge-${req.urgency.toLowerCase()}`}>{req.urgency}</span>
                  </div>
                  <p className="muted" style={{ fontSize: 14 }}>
                    {req.units} unit{req.units > 1 ? 's' : ''} · {req.region} · needed by{' '}
                    {new Date(req.neededBy).toLocaleDateString()}
                  </p>
                  {req.note && <p className="muted" style={{ fontSize: 13 }}>“{req.note}”</p>}
                </div>
                {n.status === 'PENDING' ? (
                  <div className="row">
                    <button className="btn btn-primary btn-sm" onClick={() => respond(n._id, 'PLEDGE')}>Pledge</button>
                    <button className="btn btn-ghost btn-sm" onClick={() => respond(n._id, 'DECLINE')}>Decline</button>
                  </div>
                ) : (
                  <span className="badge badge-green">Pledged ✓</span>
                )}
              </div>
            );
          })}
        </div>
        <p className="disclaimer">
          Blood type is self-reported and always confirmed by the hospital laboratory before donation.
        </p>

        <h2 className="display mt-4" style={{ fontSize: 26 }}>Donation history</h2>
        <div className="card mt-2 table-wrap">
          {history.length === 0 ? (
            <p className="muted">No donations recorded yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr><th>Date</th><th>Hospital</th><th>Blood type</th></tr>
              </thead>
              <tbody>
                {history.map((d) => (
                  <tr key={d._id}>
                    <td>{new Date(d.donatedOn).toLocaleDateString()}</td>
                    <td>{d.hospitalId?.hospitalName ?? '—'}</td>
                    <td>{d.requestId?.bloodTypeNeeded ?? '—'}</td>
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
