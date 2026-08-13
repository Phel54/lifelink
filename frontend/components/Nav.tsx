'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { clearSession, getUser, roleHome, SessionUser } from '@/lib/api';
import { IconDroplet } from '@/components/Icon';

export default function Nav() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    setUser(getUser());
  }, []);

  // Collapse the mobile menu whenever the route changes.
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const logout = () => {
    clearSession();
    setOpen(false);
    router.push('/');
  };

  return (
    <nav className="nav">
      <Link href="/" className="wordmark">
        life<span className="drop">link</span>
        <IconDroplet size={22} className="wordmark-drop" />
      </Link>

      <button
        type="button"
        className="nav-toggle"
        aria-expanded={open}
        aria-controls="nav-links"
        aria-label={open ? 'Close menu' : 'Open menu'}
        onClick={() => setOpen((v) => !v)}
      >
        <span />
      </button>

      <div id="nav-links" className={`nav-links${open ? ' open' : ''}`}>
        {user ? (
          <>
            <Link href={roleHome[user.role]} onClick={() => setOpen(false)}>
              Dashboard
            </Link>
            <span className="muted" style={{ fontWeight: 700, fontSize: 14 }}>
              {user.name.split(' ')[0]} · {user.role.toLowerCase()}
            </span>
            <button className="btn btn-outline btn-sm" onClick={logout}>
              Log out
            </button>
          </>
        ) : (
          <>
            <Link href="/#how" onClick={() => setOpen(false)}>
              How it works
            </Link>
            <Link href="/register/hospital" onClick={() => setOpen(false)}>
              Hospitals
            </Link>
            <Link href="/login" onClick={() => setOpen(false)}>
              Log in
            </Link>
            <Link href="/register/donor" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>
              Join now
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
