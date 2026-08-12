'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { clearSession, getUser, roleHome, SessionUser } from '@/lib/api';

export default function Nav() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const router = useRouter();

  useEffect(() => {
    setUser(getUser());
  }, []);

  const logout = () => {
    clearSession();
    router.push('/');
  };

  return (
    <nav className="nav">
      <Link href="/" className="wordmark">
        life<span className="drop">link</span> <span aria-hidden>🩸</span>
      </Link>
      <div className="nav-links">
        {user ? (
          <>
            <Link href={roleHome[user.role]}>Dashboard</Link>
            <span className="muted" style={{ fontWeight: 700, fontSize: 14 }}>
              {user.name.split(' ')[0]} · {user.role.toLowerCase()}
            </span>
            <button className="btn btn-outline btn-sm" onClick={logout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link href="/#how">How it works</Link>
            <Link href="/register/hospital">Hospitals</Link>
            <Link href="/login">Log in</Link>
            <Link href="/register/donor" className="btn btn-primary btn-sm">
              Join now
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
