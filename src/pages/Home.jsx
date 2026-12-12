import Link from '../components/Link';
import Footer from '../components/Footer';
import { FEATURES, HERO_CARDS, HERO_STATS } from '../data/content';

export default function Home() {
  return (
    <>
      <main>
        {/* ============== HERO ============== */}
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <span className="eyebrow">Attendance, simplified</span>
              <h1>Attendance that runs itself, <span className="grad">insight that doesn't.</span></h1>
              <p className="lead">One elegant system for taking attendance, approving leave, and understanding trends — built for teachers and students alike.</p>
              <div className="hero-cta">
                <Link href="pages/signup.html" className="btn btn-primary">Create free account</Link>
              </div>
              <div className="stat-row">
                {HERO_STATS.map((s) => (
                  <div className="stat" key={s.label}><b>{s.value}</b><span>{s.label}</span></div>
                ))}
              </div>
            </div>

            <div className="hero-visual">
              {HERO_CARDS.map((c) => (
                <div className="glass-card floating-card" style={c.pos} key={c.title}>
                  <h4>{c.title}</h4>
                  <div className={c.valueClass} style={c.valueStyle}>{c.value}</div>
                  {c.progress !== undefined && (
                    <div className="progress-bar mt-24"><span style={{ width: c.progress + '%' }}></span></div>
                  )}
                  {c.badge && <span className={'badge ' + c.badge.cls + ' mt-24'}>{c.badge.text}</span>}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============== FEATURES ============== */}
        <section className="section" id="features">
          <div className="container">
            <div className="section-head reveal">
              <span className="eyebrow">Why this system</span>
              <h2>Everything an academic day needs</h2>
              <p>From roll call to reporting — designed to feel effortless on every screen.</p>
            </div>
            <div className="feature-grid">
              {FEATURES.map((f) => (
                <article className="glass-card feature-card reveal" key={f.title}>
                  <div className="feature-icon">{f.icon}</div>
                  <h3>{f.title}</h3>
                  <p>{f.text}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* ============== FOOTER ============== */}
      <Footer />
    </>
  );
}
