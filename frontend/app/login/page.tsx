'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Nav from '@/components/Nav';
import BackLink from '@/components/BackLink';
import { api, ApiError, roleHome, setSession, SessionUser } from '@/lib/api';
import { IconDroplet, IconHospital, IconShield } from '@/components/Icon';

type Role = SessionUser['role'];

const ROLES: {
  value: Role;
  label: string;
  Icon: (p: { size?: number }) => JSX.Element;
  blurb: string;
}[] = [
  { value: 'DONOR', label: 'Donor', Icon: IconDroplet, blurb: 'See requests near you and pledge to donate.' },
  { value: 'HOSPITAL', label: 'Hospital', Icon: IconHospital, blurb: 'Post blood requests and track pledges.' },
  { value: 'ADMIN', label: 'Admin', Icon: IconShield, blurb: 'Verify hospitals and monitor the registry.' },
];

const LAST_ROLE_KEY = 'lifelink_last_role';

export default function LoginPage() {
  const [role, setRole] = useState<Role>('DONOR');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  // Holds a valid login whose role differs from the selected tab, so the user
  // can continue to their real dashboard without re-typing their password.
  const [mismatch, setMismatch] = useState<{ token: string; user: SessionUser } | null>(null);
  const router = useRouter();

  useEffect(() => {
    const saved = window.localStorage.getItem(LAST_ROLE_KEY) as Role | null;
    if (saved && ROLES.some((r) => r.value === saved)) setRole(saved);
  }, []);

  const finish = (token: string, user: SessionUser) => {
    setSession(token, user);
    window.localStorage.setItem(LAST_ROLE_KEY, user.role);
    router.push(roleHome[user.role]);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);
    setMismatch(null);
    setBusy(true);
    try {
      const res = await api<{ accessToken: string; user: SessionUser }>('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      if (res.user.role !== role) {
        setMismatch({ token: res.accessToken, user: res.user });
        return;
      }
      finish(res.accessToken, res.user);
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ['Something went wrong. Please try again.']);
    } finally {
      setBusy(false);
    }
  };

  const active = ROLES.find((r) => r.value === role)!;

  return (
    <>
      <Nav />
      <BackLink href="/" label="Home" narrow />
      <div className="container-narrow fade-in" style={{ paddingTop: 24 }}>
        <h1 className="display" style={{ fontSize: 40 }}>Welcome back</h1>
        <p className="muted mt-1 mb-2">
          Choose the account type you are signing in with. Donor, hospital and admin accounts are
          separate, so the same person can hold more than one.
        </p>
        <div className="card">
          <div className="role-tabs" role="group" aria-label="Account type">
            {ROLES.map((r) => (
              <button
                key={r.value}
                type="button"
                className="role-tab"
                aria-pressed={role === r.value}
                onClick={() => {
                  setRole(r.value);
                  setMismatch(null);
                  setErrors([]);
                }}
              >
                <span className="ico" aria-hidden>
                  <r.Icon size={18} />
                </span>
                {r.label}
              </button>
            ))}
          </div>
          <p className="muted mb-2" style={{ fontSize: 13, marginTop: -6 }}>{active.blurb}</p>

          {errors.length > 0 && <div className="alert alert-error">{errors.join(' · ')}</div>}

          {mismatch && (
            <div className="alert alert-info">
              That e-mail is registered as a <strong>{mismatch.user.role.toLowerCase()}</strong>{' '}
              account, not {active.label.toLowerCase()}.
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ marginTop: 10, width: '100%' }}
                onClick={() => finish(mismatch.token, mismatch.user)}
              >
                Continue as {mismatch.user.role.toLowerCase()}
              </button>
            </div>
          )}

          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="email">E-mail</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setMismatch(null);
                }}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setMismatch(null);
                }}
                required
              />
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
              {busy ? 'Logging in…' : `Log in as ${active.label.toLowerCase()}`}
            </button>
          </form>

          <p className="muted mt-2" style={{ fontSize: 14 }}>
            New here? <Link href="/register/donor" style={{ color: 'var(--red)', fontWeight: 800 }}>Become a donor</Link>{' '}
            or <Link href="/register/hospital" style={{ color: 'var(--red)', fontWeight: 800 }}>register a hospital</Link>.
          </p>
        </div>
      </div>
    </>
  );
}
