import Link from './Link';
import Brand from './Brand';
import { FOOTER_CONTACT, FOOTER_NAV } from '../data/content';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <div className="nav-brand"><Brand /></div>
            <p>A premium attendance platform — built for classrooms that move fast and teachers who need clarity.</p>
          </div>
          <div className="footer-col">
            <h5>About Us</h5>
            <p>Built to make attendance tracking feel effortless — for teachers who take it and students who track it.</p>
          </div>
          <div className="footer-col">
            <h5>Navigate</h5>
            {FOOTER_NAV.map((l) => <Link key={l.label} href={l.href}>{l.label}</Link>)}
          </div>
          <div className="footer-col">
            <h5>Contact Us</h5>
            {FOOTER_CONTACT.map((t) => <p key={t}>{t}</p>)}
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 Presence. Built for academic evaluation.</span>
          <span>Designed with glass, gradients and a lot of coffee.</span>
        </div>
      </div>
    </footer>
  );
}
