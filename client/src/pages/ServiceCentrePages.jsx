import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getCentre, getCentreServices, getCentres } from '../services/centreService.js';

const categoryIcons = {
  Clinic: '✚',
  Salon: '✳',
  'College Office': '▤',
  'Service Centre': '⌂',
};

function DirectoryHeader() {
  const { user, signOut } = useAuth();
  return (
    <nav className="directory-nav shell" aria-label="Main navigation">
      <Link className="brand" to="/"><span className="brand-mark">w.</span><span>waitless</span></Link>
      <div className="directory-nav-links"><Link to="/centres">Service centres</Link>{user?.role === 'customer' && <><Link to="/book-token">Book a token</Link><Link to="/bookings">My bookings</Link></>}{user?.role === 'staff' && <Link to="/staff">Staff dashboard</Link>}{user?.role === 'admin' && <Link to="/admin">Admin dashboard</Link>}<Link to="/">Home</Link></div>
      <div className="nav-account">
        {user ? <><span className="welcome-user">Hi, {user.name.split(' ')[0]}</span><button className="nav-cta nav-button" onClick={signOut}>Sign out</button></> : <><Link className="nav-login" to="/login">Sign in</Link><Link className="nav-cta" to="/register">Get started <span>↗</span></Link></>}
      </div>
    </nav>
  );
}

function DirectoryLayout({ children }) {
  return <main className="directory-page"><DirectoryHeader />{children}</main>;
}

function LoadingState() {
  return <div className="directory-state" role="status"><span className="loading-mark">✳</span><p>Finding places near you…</p></div>;
}

function ErrorState({ onRetry }) {
  return <div className="directory-state state-card"><span className="state-icon">↻</span><h2>We couldn’t load this right now.</h2><p>Check your connection and give it another try.</p><button className="button button-primary" onClick={onRetry}>Try again</button></div>;
}

function CentreCard({ centre }) {
  return (
    <Link className="centre-card" to={`/centres/${centre._id}`}>
      <div className={`centre-icon icon-${centre.category.toLowerCase().replaceAll(' ', '-')}`} aria-hidden="true">{categoryIcons[centre.category] || '✳'}</div>
      <div className="centre-card-top"><span className="category-chip">{centre.category}</span><span className="card-arrow" aria-hidden="true">↗</span></div>
      <h2>{centre.name}</h2>
      <p className="centre-description">{centre.description || 'A more relaxed way to take care of what you need.'}</p>
      <div className="centre-card-bottom"><span>⌖ {centre.address}</span><span>{centre.contactNumber}</span></div>
    </Link>
  );
}

export function ServiceCentreListPage() {
  const [centres, setCentres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadCentres = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      setCentres(await getCentres());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadCentres(); }, [loadCentres]);

  return <DirectoryLayout>
    <section className="directory-hero shell">
      <span className="section-kicker">A LITTLE LESS WAITING</span>
      <h1>Good places.<br /><em>Better use of your time.</em></h1>
      <p>Find a nearby service centre and see what they can help you with.</p>
    </section>
    <section className="centre-results shell" aria-live="polite">
      <div className="results-heading"><div><span className="section-kicker">YOUR NEIGHBOURHOOD, AT YOUR PACE</span><h2>Places to visit</h2></div>{!loading && !error && <span className="results-count">{centres.length} {centres.length === 1 ? 'place' : 'places'}</span>}</div>
      {loading ? <LoadingState /> : error ? <ErrorState onRetry={loadCentres} /> : centres.length === 0 ? <div className="directory-state state-card"><span className="state-icon">✳</span><h2>New places are on their way.</h2><p>There aren’t any active service centres to show just yet. Check back soon.</p></div> : <div className="centre-grid">{centres.map((centre) => <CentreCard centre={centre} key={centre._id} />)}</div>}
    </section>
    <footer className="footer shell"><Link className="brand" to="/"><span className="brand-mark">w.</span><span>waitless</span></Link><span>Make room for what matters.</span><span>© 2026 WaitLess</span></footer>
  </DirectoryLayout>;
}

export function ServiceCentreDetailsPage() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const [centre, setCentre] = useState(null);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const [nextCentre, nextServices] = await Promise.all([getCentre(id), getCentreServices(id)]);
      setCentre(nextCentre);
      setServices(nextServices);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { loadDetails(); }, [loadDetails]);

  return <DirectoryLayout>
    <div className="shell details-shell"><Link className="back-link" to="/centres">← All service centres</Link></div>
    {loading || authLoading ? <div className="shell"><LoadingState /></div> : error || !centre ? <div className="shell"><ErrorState onRetry={loadDetails} /></div> : <>
      <section className="details-hero shell">
        <div className={`centre-icon details-icon icon-${centre.category.toLowerCase().replaceAll(' ', '-')}`} aria-hidden="true">{categoryIcons[centre.category] || '✳'}</div>
        <span className="category-chip">{centre.category}</span>
        <h1>{centre.name}</h1>
        <p>{centre.description || 'Friendly service, with a little more room in your day.'}</p>
        <div className="details-contact"><span>⌖ {centre.address}</span><span>☎ {centre.contactNumber}</span></div>
      </section>
      <section className="service-results shell" aria-live="polite">
        <span className="section-kicker">HERE TO HELP</span><h2>Available services</h2>
        {services.length === 0 ? <div className="directory-state state-card"><span className="state-icon">✳</span><h2>Services will be listed here soon.</h2><p>This centre hasn’t added any active services yet.</p></div> : <div className="service-grid">{services.map((service) => <article className="service-card" key={service._id}><span className="service-card-icon" aria-hidden="true">✦</span><span className="service-time">~ {service.averageServiceTime} min</span><h3>{service.name}</h3><p>{service.description || 'More details are available at the service centre.'}</p>{(!user || user.role === 'customer') && <Link className="text-link" to={user ? `/book-token?centre=${centre._id}&service=${service._id}` : `/login?returnTo=${encodeURIComponent(`/book-token?centre=${centre._id}&service=${service._id}`)}`}>Book this service →</Link>}</article>)}</div>}
      </section>
    </>}
    <footer className="footer shell"><Link className="brand" to="/"><span className="brand-mark">w.</span><span>waitless</span></Link><span>Make room for what matters.</span><span>© 2026 WaitLess</span></footer>
  </DirectoryLayout>;
}
