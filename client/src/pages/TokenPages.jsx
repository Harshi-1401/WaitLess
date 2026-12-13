import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getCentreServices, getCentres } from '../services/centreService.js';
import { bookToken, cancelBooking, getBooking, getMyBookings } from '../services/tokenService.js';

function Header() {
  const { user, signOut } = useAuth();
  return <nav className="directory-nav shell" aria-label="Main navigation">
    <Link className="brand" to="/"><span className="brand-mark">w.</span><span>waitless</span></Link>
    <div className="directory-nav-links"><Link to="/centres">Service centres</Link>{user?.role === 'customer' && <><Link to="/book-token">Book a token</Link><Link to="/bookings">My bookings</Link> </>}{user?.role === 'staff' && <Link to="/staff">Staff dashboard</Link>}{user?.role === 'admin' && <Link to="/admin">Admin dashboard</Link>}</div>
    <div className="nav-account">{user ? <><span className="welcome-user">Hi, {user.name.split(' ')[0]}</span><button className="nav-cta nav-button" onClick={signOut}>Sign out</button></> : <Link className="nav-login" to="/login">Sign in</Link>}</div>
  </nav>;
}

function Layout({ children }) {
  return <main className="directory-page"><Header />{children}<footer className="footer shell"><Link className="brand" to="/"><span className="brand-mark">w.</span><span>waitless</span></Link><span>Make room for what matters.</span><span>© 2026 WaitLess</span></footer></main>;
}
function Message({ children, success = false }) { return <p className={success ? 'staff-notice' : 'form-error'} role={success ? 'status' : 'alert'}>{children}</p>; }
function errorText(error) { return error.response?.data?.message || 'Something went wrong. Please try again.'; }

function useCustomer() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && !user) navigate('/login', { replace: true });
    else if (!loading && user?.role !== 'customer') navigate(user.role === 'admin' ? '/admin' : '/staff', { replace: true });
  }, [loading, user, navigate]);
  return { user, loading };
}

function BookingCard({ booking, onCancel, busy = false }) {
  const { token, service, centre, currentTokenNumber, queuePosition, customersAhead, estimatedWaitingTimeMinutes } = booking;
  const [travel, setTravel] = useState('');
  const departure = new Date(new Date(booking.estimatedServiceTime).getTime() - Number(travel || 0) * 60_000);
  const canCancel = ['Waiting', 'Serving'].includes(token.status);
  return <article className="token-card">
    <div className="token-card-heading"><div><span className="section-kicker">TOKEN #{token.tokenNumber}</span><h2>{service?.name || 'Service'}</h2><p>{centre?.name || 'Service centre'}</p></div><span className={`token-status status-${token.status.toLowerCase()}`}>{token.status}</span></div>
    <div className="token-stats"><div><span>Current token</span><strong>{currentTokenNumber ?? '—'}</strong></div><div><span>Queue position</span><strong>{queuePosition ?? '—'}</strong></div><div><span>Customers ahead</span><strong>{customersAhead}</strong></div><div><span>Estimated wait</span><strong>~{estimatedWaitingTimeMinutes} min</strong></div></div>
    <p className="queue-note">Queue estimates are approximate and may change.</p>
    <label className="travel-entry">Your travel time in minutes<input type="number" min="0" max="1440" step="1" value={travel} onChange={(event) => setTravel(event.target.value)} placeholder="e.g. 20" /></label>
    {travel !== '' && <p className="departure-suggestion">Suggested departure: <strong>{departure.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</strong><br /><small>Estimated service time minus your travel time. Queue estimates may change.</small></p>}
    {canCancel && <button className="button button-outline" disabled={busy} onClick={() => onCancel(token._id)}>{busy ? 'Cancelling…' : 'Cancel booking'}</button>}
    <Link className="text-link" to={`/bookings/${token._id}`}>Track this booking →</Link>
  </article>;
}

export function BookTokenPage() {
  const { loading: authLoading } = useCustomer();
  const [search] = useSearchParams();
  const [centres, setCentres] = useState([]); const [services, setServices] = useState([]);
  const [centreId, setCentreId] = useState(search.get('centre') || ''); const [serviceId, setServiceId] = useState(search.get('service') || '');
  const [loadingCentres, setLoadingCentres] = useState(true); const [loadingServices, setLoadingServices] = useState(false);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const navigate = useNavigate();
  useEffect(() => { getCentres().then(setCentres).catch((e) => setError(errorText(e))).finally(() => setLoadingCentres(false)); }, []);
  useEffect(() => {
    if (!centreId) { setServices([]); return; }
    setLoadingServices(true);
    getCentreServices(centreId).then(setServices).catch((e) => { setServices([]); setError(errorText(e)); }).finally(() => setLoadingServices(false));
  }, [centreId]);
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { const booking = await bookToken({ centreId, serviceId }); navigate(`/booking-confirmation/${booking.token._id}`); }
    catch (e) { setError(errorText(e)); }
    finally { setBusy(false); }
  }
  return <Layout><section className="shell token-page"><span className="section-kicker">YOUR TIME, YOURS</span><h1>Book a token</h1><p>Choose a centre and service to join today's queue.</p>
    {authLoading ? <div className="directory-state" role="status">Checking your sign-in…</div> : <form className="auth-form token-form" onSubmit={submit}>
      <label>Service centre<select required disabled={loadingCentres} value={centreId} onChange={(event) => { setCentreId(event.target.value); setServiceId(''); }}><option value="">{loadingCentres ? 'Loading centres…' : 'Choose a centre'}</option>{centres.map((centre) => <option value={centre._id} key={centre._id}>{centre.name}</option>)}</select></label>
      <label>Service<select required disabled={!centreId || loadingServices} value={serviceId} onChange={(event) => setServiceId(event.target.value)}><option value="">{loadingServices ? 'Loading services…' : 'Choose a service'}</option>{services.map((service) => <option value={service._id} key={service._id}>{service.name} (~{service.averageServiceTime} min)</option>)}</select></label>
      {error && <Message>{error}</Message>}{!loadingCentres && !centres.length && !error && <p className="staff-empty">No active service centres are available yet.</p>}
      <button className="button button-primary" disabled={busy || !serviceId || loadingCentres || loadingServices}>{busy ? 'Booking…' : 'Book token'}</button>
    </form>}
  </section></Layout>;
}

export function BookingConfirmationPage() {
  const { id } = useParams(); const { loading: authLoading } = useCustomer();
  const [booking, setBooking] = useState(null); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [busy, setBusy] = useState(false); const [loading, setLoading] = useState(true);
  const load = useCallback(async () => { setLoading(true); setError(''); try { setBooking(await getBooking(id)); } catch (e) { setError(errorText(e)); } finally { setLoading(false); } }, [id]);
  useEffect(() => { load(); }, [load]);
  async function cancel(tokenId) { setBusy(true); setError(''); setNotice(''); try { await cancelBooking(tokenId); setNotice('Your booking was cancelled.'); await load(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); } }
  return <Layout><section className="shell token-page"><span className="section-kicker">BOOKING CONFIRMATION</span><h1>Your spot is saved.</h1>
    {authLoading || loading ? <div className="directory-state" role="status">Loading booking and queue…</div> : error ? <Message>{error}</Message> : booking && <BookingCard booking={booking} onCancel={cancel} busy={busy} />}
    {notice && <Message success>{notice}</Message>}{booking && <button className="button button-outline" onClick={load} disabled={loading}>Refresh queue</button>}
    <p><Link className="text-link" to="/bookings">My bookings →</Link></p>
  </section></Layout>;
}

export function MyBookingsPage() {
  const { loading: authLoading } = useCustomer(); const [bookings, setBookings] = useState([]);
  const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [loading, setLoading] = useState(true); const [busyId, setBusyId] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { setBookings(await getMyBookings()); } catch (e) { setError(errorText(e)); } finally { setLoading(false); } }, []);
  useEffect(() => { load(); }, [load]);
  async function cancel(id) { setBusyId(id); setError(''); setNotice(''); try { await cancelBooking(id); setNotice('Your booking was cancelled.'); await load(); } catch (e) { setError(errorText(e)); } finally { setBusyId(''); } }
  return <Layout><section className="shell token-page"><span className="section-kicker">YOUR BOOKINGS</span><h1>My bookings</h1><button className="button button-outline" onClick={load} disabled={loading}>{loading ? 'Refreshing…' : 'Refresh queue'}</button>
    {error && <Message>{error}</Message>}{notice && <Message success>{notice}</Message>}{authLoading || loading ? <div className="directory-state" role="status">Loading your bookings…</div> : bookings.length ? <div className="token-list">{bookings.map((booking) => <BookingCard booking={booking} onCancel={cancel} busy={busyId === booking.token._id} key={booking.token._id} />)}</div> : !error && <div className="directory-state state-card"><h2>No bookings yet</h2><p>Choose a service centre to save your place in line.</p><Link className="button button-primary" to="/centres">Browse service centres</Link></div>}
  </section></Layout>;
}

export function QueueTrackingPage() { return <BookingConfirmationPage />; }
