'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import Nav from '@/components/Nav';
import BackLink from '@/components/BackLink';
import { api, ApiError, BLOOD_TYPES, REGIONS, setSession } from '@/lib/api';

export default function RegisterDonorPage() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    bloodType: 'O+',
    region: 'Greater Accra',
    lastDonationDate: '',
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
      const body: any = { ...form };
      if (!body.lastDonationDate) delete body.lastDonationDate;
      const res = await api<{ accessToken: string; user: any }>('/auth/register/donor', {
        method: 'POST',
        body,
      });
      setSession(res.accessToken, res.user);
      router.push('/donor');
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
        <h1 className="display" style={{ fontSize: 40 }}>Become a donor</h1>
        <p className="muted mt-1 mb-2">Two minutes now, a life saved later.</p>
        <div className="card">
          {errors.length > 0 && <div className="alert alert-error">{errors.join(' · ')}</div>}
          <form onSubmit={submit}>
            <div className="field">
              <label>Full name</label>
              <input value={form.name} onChange={(e) => set('name', e.target.value)} required maxLength={100} />
            </div>
            <div className="field">
              <label>E-mail</label>
              <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required />
            </div>
            <div className="field">
              <label>Password (min 8 characters)</label>
              <input type="password" value={form.password} onChange={(e) => set('password', e.target.value)} required minLength={8} />
            </div>
            <div className="field">
              <label>Phone</label>
              <input value={form.phone} onChange={(e) => set('phone', e.target.value)} required placeholder="+233 20 000 0000" />
            </div>
            <div className="grid-2">
              <div className="field">
                <label>Blood type</label>
                <select value={form.bloodType} onChange={(e) => set('bloodType', e.target.value)}>
                  {BLOOD_TYPES.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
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
            <div className="field">
              <label>Last donation date (optional)</label>
              <input type="date" value={form.lastDonationDate} onChange={(e) => set('lastDonationDate', e.target.value)} />
            </div>
            <button className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
              {busy ? 'Creating account…' : 'Join the registry'}
            </button>
          </form>
          <p className="disclaimer">
            Your contact details stay private. A hospital only sees your phone number after you
            pledge to one of its requests.
          </p>
        </div>
      </div>
    </>
  );
}
