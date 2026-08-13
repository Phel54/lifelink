import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'LifeLink · Every Drop Saves a Life',
  description:
    'Blood donor registry & emergency matching. Verified hospitals post requests; compatible donors nearby get notified in seconds.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="frame">
          <div className="card-page">{children}</div>
        </div>
      </body>
    </html>
  );
}
