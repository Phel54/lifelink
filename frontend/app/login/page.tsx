'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Nav from '@/components/Nav';
import { api, ApiError, roleHome, setSession } from '@/lib/api';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);
    setBusy(true);
    try {
      const res = await api<{ accessToken: string; user: any }>('/auth/login', {
        method: 'POST',
        body: { email, password },
      });
      setSession(res.accessToken, res.user);
      router.push(roleHome[res.user.role as keyof typeof roleHome]);
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ['Something went wrong. Please try again.']);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Nav />
      <div className="container-narrow fade-in" style={{ paddingTop: 24 }}>
        <h1 className="display" style={{ fontSize: 40 }}>Welcome back</h1>
        <p className="muted mt-1 mb-2">Log in to your LifeLink account.</p>
        <div className="card">
          {errors.length > 0 && (
            <div className="alert alert-error">{errors.join(' · ')}</div>
          )}
          <form onSubmit={submit}>
            <div className="field">
              <label htmlFor="email">E-mail</label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="password">Password</label>
              <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
              {busy ? 'Logging in…' : 'Log in'}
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
