import QueueCard from '../components/QueueCard.jsx';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const steps = [
  { number: '01', title: 'Find your place', text: 'Scan a code or open a link. Joining the line takes just a moment.' },
  { number: '02', title: 'Go do your thing', text: 'Keep an eye on your place from anywhere. No more standing around.' },
  { number: '03', title: 'Arrive at the right time', text: 'A friendly nudge lets you know when your spot is nearly up.' },
];

export default function LandingPage() {
  const { user, signOut } = useAuth();
  return (
    <main>
      <nav className="nav shell" aria-label="Main navigation">
        <a className="brand" href="#home" aria-label="WaitLess home"><span className="brand-mark">w.</span><span>waitless</span></a>
        <div className="nav-links"><Link to="/centres">Service centres</Link><a href="#how-it-works">How it works</a><a href="#for-businesses">For businesses</a></div>
        <div className="nav-account">{user ? <><Link className="nav-login" to={user.role === 'admin' ? '/admin' : user.role === 'staff' ? '/staff' : '/bookings'}>{user.role === 'admin' ? 'Admin dashboard' : user.role === 'staff' ? 'Staff dashboard' : 'My bookings'}</Link><span className="welcome-user">Hi, {user.name.split(' ')[0]}</span><button className="nav-cta nav-button" onClick={signOut}>Sign out</button></> : <><Link className="nav-login" to="/login">Sign in</Link><Link className="nav-cta" to="/register">Get started <span aria-hidden="true">↗</span></Link></>}</div>
      </nav>

      <section className="hero shell" id="home">
        <div className="hero-copy">
          <div className="pill"><span className="pill-sparkle">✳</span> A little more living, a little less waiting</div>
          <h1>Life’s too short<br />to <span className="headline-accent">stand in line.</span></h1>
          <p className="hero-description">Your spot is saved. Your time is yours. WaitLess lets you join the queue and get back to the good stuff.</p>
          <div className="hero-actions"><Link className="button button-primary" to="/register">Get started <span aria-hidden="true">↗</span></Link><a className="text-link" href="#how-it-works">See how it works <span aria-hidden="true">↓</span></a></div>
          <div className="social-proof"><div className="avatar-stack" aria-hidden="true"><span>J</span><span>M</span><span>A</span><span>K</span></div><p><strong>More doing, less queuing.</strong><br />A better kind of waiting starts here.</p></div>
        </div>

        <div className="hero-visual">
          <div className="sunburst" aria-hidden="true">✳</div>
          <div className="blob blob-back" aria-hidden="true" />
          <QueueCard />
          <div className="floating-note"><span className="note-icon">☕</span><span><strong>Your coffee’s almost ready</strong><small>Good things take less waiting.</small></span><span className="note-check">✓</span></div>
          <span className="visual-caption">A calmer way to wait <span>↗</span></span>
        </div>
      </section>

      <section className="trust-strip"><div className="shell trust-inner"><span>MADE FOR THE MOMENTS IN BETWEEN</span><div className="trust-items"><span>☕ Coffee runs</span><span>✿ Everyday errands</span><span>✳ Days out</span><span>♡ Your time</span></div></div></section>

      <section className="how-section shell" id="how-it-works">
        <div className="section-heading"><span className="section-kicker">THE WAITLESS WAY</span><h2>Your day, with more <span>day in it.</span></h2><p>Waiting happens. Losing your time to it doesn’t have to.</p></div>
        <div className="steps-grid">{steps.map((step) => <article className="step" key={step.number}><span className="step-number">{step.number}</span><h3>{step.title}</h3><p>{step.text}</p></article>)}</div>
      </section>

      <section className="business-banner shell" id="for-businesses"><div><span className="section-kicker">A NICER LINE STARTS HERE</span><h2>Give your customers<br />their time back.</h2><p>Bring a little more ease to every visit with WaitLess.</p></div><a className="button button-light" href="#get-started">I run a business <span aria-hidden="true">↗</span></a><span className="banner-flower" aria-hidden="true">✳</span></section>

      <footer className="footer shell" id="get-started"><a className="brand" href="#home"><span className="brand-mark">w.</span><span>waitless</span></a><span>Make room for what matters.</span><span>© 2026 WaitLess</span></footer>
    </main>
  );
}
