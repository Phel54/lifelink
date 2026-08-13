'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

/**
 * Back navigation for every page below the landing page.
 *
 * Given `href`, it renders a plain link (predictable destination, works on a
 * cold load / shared URL). Without `href` it steps back through history, and
 * falls back to `fallback` when there is nothing to go back to — e.g. the page
 * was opened directly in a new tab.
 */
export default function BackLink({
  href,
  label = 'Back',
  fallback = '/',
  narrow = false,
}: {
  href?: string;
  label?: string;
  fallback?: string;
  narrow?: boolean;
}) {
  const router = useRouter();

  const inner = (
    <>
      <span className="chev" aria-hidden>
        ←
      </span>
      {label}
    </>
  );

  return (
    <div className={`page-top${narrow ? ' narrow' : ''}`}>
      {href ? (
        <Link href={href} className="back-link">
          {inner}
        </Link>
      ) : (
        <button
          type="button"
          className="back-link"
          onClick={() => {
            if (typeof window !== 'undefined' && window.history.length > 1) router.back();
            else router.push(fallback);
          }}
        >
          {inner}
        </button>
      )}
    </div>
  );
}
