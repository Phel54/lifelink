import Link from 'next/link';
import Ekg from '@/components/Ekg';
import Nav from '@/components/Nav';
import { IconClock, IconDroplet, IconHospital } from '@/components/Icon';

export default function Landing() {
  return (
    <>
      <Nav />
      <section className="hero">
        <div className="droplet-wrap">
          <span className="pulse-ring" />
          <span className="pulse-ring" />
          <span className="pulse-ring" />
          <div className="droplet" />
        </div>
        <h1 className="display">
          Every Drop
          <br />
          Saves a Life
        </h1>
        <p className="sub">
          Verified hospitals post blood requests. Compatible, eligible donors nearby get
          notified in seconds, not hours of phone calls.
        </p>
        <div className="row" style={{ justifyContent: 'center', gap: 14, flexWrap: 'wrap' }}>
          <Link href="/register/donor" className="btn btn-primary">
            Become a donor
          </Link>
          <Link href="/register/hospital" className="btn btn-outline">
            Register a hospital
          </Link>
        </div>
        <div className="capsules">
          <span className="capsule c1">
            <IconHospital size={17} />
            Verified hospitals
          </span>
          <span className="capsule c2">
            <IconDroplet size={17} />
            8 blood types matched
          </span>
          <span className="capsule c3">
            <IconClock size={17} />
            90-day rest tracking
          </span>
        </div>
      </section>

      <Ekg />

      <section id="how" className="container" style={{ paddingBottom: 40 }}>
        <p className="section-label" style={{ textAlign: 'center' }}>
          How it works
        </p>
        <h2 className="display" style={{ textAlign: 'center', marginTop: 6 }}>
          Type-matched. Region-aware.
        </h2>
        <div className="grid-2 mt-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
          <div className="card">
            <div className="bt-tile">1</div>
            <h3 className="mt-2" style={{ fontFamily: 'var(--font-display)' }}>Donors register</h3>
            <p className="muted mt-1">
              Blood type, region and availability. A two-minute sign-up puts you on the registry.
            </p>
          </div>
          <div className="card">
            <div className="bt-tile">2</div>
            <h3 className="mt-2" style={{ fontFamily: 'var(--font-display)' }}>Hospitals request</h3>
            <p className="muted mt-1">
              Admin-verified hospitals post what they need: type, units, urgency, needed-by date.
            </p>
          </div>
          <div className="card">
            <div className="bt-tile critical">3</div>
            <h3 className="mt-2" style={{ fontFamily: 'var(--font-display)' }}>LifeLink matches</h3>
            <p className="muted mt-1">
              The compatibility matrix finds eligible donors in the same region and notifies them
              instantly. Pledge with one tap.
            </p>
          </div>
        </div>
        <p className="disclaimer" style={{ textAlign: 'center' }}>
          Blood types are self-reported and always confirmed by the hospital laboratory before
          transfusion. LifeLink is a donor-recruitment tool, not a clinical decision system.
        </p>
      </section>
    </>
  );
}
