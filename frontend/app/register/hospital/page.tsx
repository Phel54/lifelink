'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Nav from '@/components/Nav';
import BackLink from '@/components/BackLink';
import { api, ApiError, REGIONS, setSession } from '@/lib/api';

export default function RegisterHospitalPage() {
  const [form, setForm] = useState({
    hospitalName: '',
    name: '',
    email: '',
    password: '',
    phone: '',
    region: 'Greater Accra',
  });
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);
    setBusy(true);
    try {
      const res = await api<{ accessToken: string; user: any }>('/auth/register/hospital', {
        method: 'POST',
        body: form,
      });
      setSession(res.accessToken, res.user);
      router.push('/hospital');
    } catch (err) {
      setErrors(err instanceof ApiError ? err.messages : ['Something went wrong. Please try again.']);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Nav />
      <BackLink href="/" label="Home" narrow />
      <div className="container-narrow fade-in" style={{ paddingTop: 24 }}>
        <h1 className="display" style={{ fontSize: 40 }}>Register your hospital</h1>
        <p className="muted mt-1 mb-2">
          An administrator verifies every hospital before it can post blood requests.
        </p>
        <div className="card">
          {errors.length > 0 && <div className="alert alert-error">{errors.join(' · ')}</div>}
          <form onSubmit={submit}>
            <div className="field">
              <label>Hospital / facility name</label>
              <input value={form.hospitalName} onChange={(e) => set('hospitalName', e.target.value)} required maxLength={150} />
            </div>
            <div className="field">
              <label>Contact person</label>
              <input value={form.name} onChange={(e) => set('name', e.target.value)} required maxLength={100} />
            </div>
            <div className="field">
              <label>Work e-mail</label>
              <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required />
            </div>
            <div className="field">
              <label>Password (min 8 characters)</label>
              <input type="password" value={form.password} onChange={(e) => set('password', e.target.value)} required minLength={8} />
            </div>
            <div className="grid-2">
              <div className="field">
                <label>Phone</label>
                <input value={form.phone} onChange={(e) => set('phone', e.target.value)} required placeholder="+233 30 000 0000" />
              </div>
              <div className="field">
                <label>Region</label>
                <select value={form.region} onChange={(e) => set('region', e.target.value)}>
                  {REGIONS.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
              {busy ? 'Submitting…' : 'Submit for verification'}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
