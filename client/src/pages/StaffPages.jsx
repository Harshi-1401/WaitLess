import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { callNextCustomer, completeCustomer, getAssignedServices, getStaffQueue, skipCustomer } from '../services/staffService.js';

function StaffLayout({ children }) {
  const { user, signOut } = useAuth();
  return <main className="directory-page"><nav className="directory-nav shell"><Link className="brand" to="/"><span className="brand-mark">w.</span><span>waitless</span></Link><div className="directory-nav-links"><Link to="/staff">Dashboard</Link><Link to="/centres">Customer site</Link></div><div className="nav-account"><span className="welcome-user">{user?.name}</span><button className="nav-cta nav-button" onClick={signOut}>Sign out</button></div></nav>{children}<footer className="footer shell"><span>WaitLess staff tools</span><span>Make room for what matters.</span></footer></main>;
}
function message(error) { return error.response?.data?.message || 'Something went wrong. Please try again.'; }
function TokenRows({ title, tokens, empty }) { return <section className="staff-section"><div className="staff-section-title"><h2>{title}</h2><span>{tokens.length}</span></div>{tokens.length ? <div className="staff-token-list">{tokens.map((token) => <article className="staff-token-row" key={token._id}><strong>#{token.tokenNumber}</strong><span>{token.customerId?.name || 'Customer'}</span><small>{token.customerId?.email}</small></article>)}</div> : <p className="staff-empty">{empty}</p>}</section>; }

export function StaffDashboardPage() {
  const { user, loading } = useAuth(); const navigate = useNavigate(); const { serviceId: routeServiceId } = useParams();
  const [services, setServices] = useState([]); const [servicesLoading, setServicesLoading] = useState(true); const [queueLoading, setQueueLoading] = useState(false); const [selectedId, setSelectedId] = useState(routeServiceId || ''); const [queue, setQueue] = useState(null); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => { if (!loading && user?.role !== 'staff') navigate(!user ? '/login' : user.role === 'admin' ? '/admin' : '/', { replace: true }); }, [loading, user, navigate]);
  useEffect(() => {
    if (loading || user?.role !== 'staff') return;
    getAssignedServices().then((rows) => { setServices(rows); setSelectedId((current) => current || rows[0]?._id || ''); }).catch((e) => setError(message(e))).finally(() => setServicesLoading(false));
  }, [loading, user?.role]);
  const refresh = useCallback(async (id = selectedId) => { if (!id) return; setQueueLoading(true); setError(''); try { setQueue(await getStaffQueue(id)); } catch (e) { setError(message(e)); } finally { setQueueLoading(false); } }, [selectedId]);
  useEffect(() => { if (routeServiceId) setSelectedId(routeServiceId); }, [routeServiceId]);
  useEffect(() => { if (!loading && user?.role === 'staff' && selectedId) refresh(selectedId); }, [loading, user, selectedId, refresh]);
  async function action(work) { setBusy(true); setError(''); setNotice(''); try { const result = await work(); setQueue(result.queue); setNotice(result.message); } catch (e) { setError(message(e)); await refresh(); } finally { setBusy(false); } }
  if (loading || user?.role !== 'staff') return null;
  const waiting = queue?.waitingTokens || []; const completed = queue?.completedTokens || []; const skipped = queue?.skippedTokens || []; const serving = queue?.servingToken;
  return <StaffLayout><section className="shell staff-page"><div className="staff-page-heading"><div><span className="section-kicker">STAFF DASHBOARD</span><h1>Queue management</h1><p>Manage customers at your assigned service centres.</p></div><button className="button button-outline" onClick={() => refresh()} disabled={!selectedId || queueLoading}>{queueLoading ? 'Refreshing…' : 'Refresh queue'}</button></div>
    <section className="staff-selector"><label>Service<select value={selectedId} disabled={servicesLoading} onChange={(e) => { setSelectedId(e.target.value); navigate(e.target.value ? `/staff/queue/${e.target.value}` : '/staff'); }}><option value="">{servicesLoading ? 'Loading assigned services…' : 'Choose an assigned service'}</option>{services.map((service) => <option value={service._id} key={service._id}>{service.centreId?.name} — {service.name}</option>)}</select></label>{queue && <div><span className="section-kicker">SERVICE CENTRE</span><strong>{queue.centre?.name}</strong></div>}</section>
    {servicesLoading && <p className="staff-empty" role="status">Loading assigned services…</p>}{!servicesLoading && !services.length && !error && <p className="staff-empty">No services are assigned to your account. Ask an administrator to assign a service centre.</p>}{queueLoading && !queue && <p className="staff-empty" role="status">Loading queue…</p>}{error && <p className="staff-alert" role="alert">{error}</p>}{notice && <p className="staff-notice" role="status">{notice}</p>}
    {queue && <><div className="staff-metrics"><article><span>Waiting</span><strong>{waiting.length}</strong></article><article><span>Currently serving</span><strong>{serving ? `#${serving.tokenNumber}` : '—'}</strong></article><article><span>Completed</span><strong>{completed.length}</strong></article><article><span>Skipped</span><strong>{skipped.length}</strong></article><article><span>Queue status</span><strong>{queue.status}</strong></article></div>
      <section className="serving-panel"><div><span className="section-kicker">CURRENT CUSTOMER</span><h2>{serving ? `Token #${serving.tokenNumber}` : 'No customer is being served'}</h2><p>{serving?.customerId?.name || (serving ? 'Customer' : 'Call the next waiting token to begin.')}</p></div><div className="staff-actions"><button className="button button-primary" onClick={() => action(() => callNextCustomer(selectedId))} disabled={busy || !selectedId || Boolean(serving) || waiting.length === 0}>Call Next</button><button className="button button-outline" onClick={() => action(() => completeCustomer(serving._id))} disabled={busy || !serving}>Mark Completed</button><button className="button button-outline" onClick={() => action(() => skipCustomer(serving._id))} disabled={busy || !serving}>Skip Customer</button></div></section>
      <div className="staff-lists"><TokenRows title="Waiting customers" tokens={waiting} empty="No customers are waiting."/><TokenRows title="Completed customers" tokens={completed} empty="No completed customers yet."/><TokenRows title="Skipped customers" tokens={skipped} empty="No skipped customers."/></div></>}
  </section></StaffLayout>;
}
