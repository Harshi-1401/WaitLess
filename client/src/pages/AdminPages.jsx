import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { createAdminCentre, createAdminService, createAdminStaff, getAdminCentres, getAdminServices, getAdminStaff, reviewAdminStaff, updateAdminCentre, updateAdminService } from '../services/adminService.js';

const categories = ['Clinic', 'Salon', 'College Office', 'Service Centre'];
const emptyCentre = { name: '', description: '', address: '', category: 'Clinic', contactNumber: '' };
const emptyService = { name: '', description: '', averageServiceTime: 15 };
const emptyStaff = { name: '', email: '', password: '', centreIds: [] };
const errorText = (error) => error.response?.data?.message || 'Something went wrong. Please try again.';

function AdminLayout({ children }) {
  const { user, signOut } = useAuth();
  return <main className="directory-page"><nav className="directory-nav shell" aria-label="Admin navigation"><Link className="brand" to="/"><span className="brand-mark">w.</span><span>waitless</span></Link><div className="directory-nav-links"><Link to="/admin">Admin dashboard</Link><Link to="/centres">Customer site</Link></div><div className="nav-account"><span className="welcome-user">{user?.name}</span><button className="nav-cta nav-button" onClick={signOut}>Sign out</button></div></nav>{children}<footer className="footer shell"><span>WaitLess administration</span><span>Centre, service, and staff management</span></footer></main>;
}

function Alert({ children, success = false }) { return <p className={success ? 'admin-success' : 'admin-error'} role={success ? 'status' : 'alert'}>{children}</p>; }

export function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth(); const navigate = useNavigate();
  const [centres, setCentres] = useState([]); const [staff, setStaff] = useState([]); const [services, setServices] = useState([]);
  const [selectedId, setSelectedId] = useState(''); const [centreForm, setCentreForm] = useState(emptyCentre); const [serviceForm, setServiceForm] = useState(emptyService); const [editingServiceId, setEditingServiceId] = useState(''); const [staffForm, setStaffForm] = useState(emptyStaff);
  const [pageLoading, setPageLoading] = useState(true); const [servicesLoading, setServicesLoading] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!authLoading && user?.role !== 'admin') navigate(!user ? '/login' : user.role === 'staff' ? '/staff' : '/', { replace: true });
  }, [authLoading, user, navigate]);

  const loadDashboard = useCallback(async () => {
    setPageLoading(true); setError('');
    try {
      const [nextCentres, nextStaff] = await Promise.all([getAdminCentres(), getAdminStaff()]);
      setCentres(nextCentres); setStaff(nextStaff);
      setSelectedId((current) => current || nextCentres[0]?._id || '');
    } catch (requestError) { setError(errorText(requestError)); }
    finally { setPageLoading(false); }
  }, []);
  useEffect(() => { if (!authLoading && user?.role === 'admin') loadDashboard(); }, [authLoading, user, loadDashboard]);

  const loadServices = useCallback(async () => {
    if (!selectedId) { setServices([]); return; }
    setServicesLoading(true);
    try { setServices(await getAdminServices(selectedId)); }
    catch (requestError) { setError(errorText(requestError)); }
    finally { setServicesLoading(false); }
  }, [selectedId]);
  useEffect(() => {
    setEditingServiceId('');
    setServiceForm(emptyService);
    const centre = centres.find((item) => item._id === selectedId);
    if (centre) setCentreForm({ name: centre.name, description: centre.description || '', address: centre.address, category: centre.category, contactNumber: centre.contactNumber });
    else setCentreForm(emptyCentre);
    loadServices();
  }, [selectedId, centres, loadServices]);

  async function refreshAll(message = '') { setNotice(message); await loadDashboard(); await loadServices(); }
  async function saveCentre(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try {
      const centre = await createAdminCentre(centreForm);
      setCentres((current) => [centre, ...current]); setSelectedId(centre._id); setNotice('Service centre created.'); setCentreForm({ name: centre.name, description: centre.description, address: centre.address, category: centre.category, contactNumber: centre.contactNumber });
    } catch (requestError) { setError(errorText(requestError)); }
    finally { setBusy(false); }
  }
  async function editCentre(event) {
    event.preventDefault(); if (!selectedId) return;
    setBusy(true); setError(''); setNotice('');
    try { const updated = await updateAdminCentre(selectedId, centreForm); setCentres((current) => current.map((item) => item._id === selectedId ? updated : item)); setNotice('Service centre updated.'); }
    catch (requestError) { setError(errorText(requestError)); }
    finally { setBusy(false); }
  }
  async function toggleCentre() {
    const centre = centres.find((item) => item._id === selectedId); if (!centre) return;
    setBusy(true); setError(''); setNotice('');
    try { const updated = await updateAdminCentre(selectedId, { isActive: !centre.isActive }); setCentres((current) => current.map((item) => item._id === selectedId ? updated : item)); setNotice(updated.isActive ? 'Service centre activated.' : 'Service centre deactivated.'); }
    catch (requestError) { setError(errorText(requestError)); }
    finally { setBusy(false); }
  }
  async function saveService(event) {
    event.preventDefault(); if (!selectedId) return;
    setBusy(true); setError(''); setNotice('');
    try {
      if (editingServiceId) { await updateAdminService(editingServiceId, serviceForm); setNotice('Service updated.'); }
      else { await createAdminService(selectedId, serviceForm); setNotice('Service added.'); }
      setEditingServiceId(''); setServiceForm(emptyService); await loadServices();
    } catch (requestError) { setError(errorText(requestError)); }
    finally { setBusy(false); }
  }
  function editService(service) { setEditingServiceId(service._id); setServiceForm({ name: service.name, description: service.description || '', averageServiceTime: service.averageServiceTime }); }
  async function toggleService(service) {
    setBusy(true); setError(''); setNotice('');
    try { await updateAdminService(service._id, { isActive: !service.isActive }); await loadServices(); setNotice(service.isActive ? 'Service deactivated.' : 'Service activated.'); }
    catch (requestError) { setError(errorText(requestError)); }
    finally { setBusy(false); }
  }
  async function provisionStaff(event) {
    event.preventDefault(); setBusy(true); setError(''); setNotice('');
    try { const created = await createAdminStaff(staffForm); setStaff((current) => [created, ...current]); setStaffForm(emptyStaff); setNotice('Staff account created and assigned.'); }
    catch (requestError) { setError(errorText(requestError)); }
    finally { setBusy(false); }
  }
  async function reviewStaff(account, action) {
    setBusy(true); setError(''); setNotice('');
    try {
      const updated = await reviewAdminStaff(account._id, action, action === 'approve' ? account.reviewCentreIds || [] : undefined);
      setStaff((current) => current.map((entry) => entry._id === updated._id ? { ...entry, ...updated } : entry));
      setNotice(action === 'approve' ? 'Staff request approved and centre access assigned.' : 'Staff request rejected.');
    } catch (requestError) { setError(errorText(requestError)); }
    finally { setBusy(false); }
  }
  function toggleRequestCentre(staffId, centreId) {
    setStaff((current) => current.map((account) => account._id !== staffId ? account : { ...account, reviewCentreIds: (account.reviewCentreIds || []).includes(centreId) ? account.reviewCentreIds.filter((id) => id !== centreId) : [...(account.reviewCentreIds || []), centreId] }));
  }
  function toggleStaffCentre(id) { setStaffForm((current) => ({ ...current, centreIds: current.centreIds.includes(id) ? current.centreIds.filter((item) => item !== id) : [...current.centreIds, id] })); }

  if (authLoading || user?.role !== 'admin') return null;
  const selectedCentre = centres.find((item) => item._id === selectedId);
  const activeCentres = centres.filter((item) => item.isActive);
  return <AdminLayout><section className="shell admin-page">
    <div className="admin-page-heading"><div><span className="section-kicker">ADMINISTRATION</span><h1>Manage WaitLess</h1><p>Manage service centres, services, and staff access.</p></div><button className="button button-outline" onClick={() => refreshAll()} disabled={pageLoading}>{pageLoading ? 'Refreshing…' : 'Refresh data'}</button></div>
    {error && <Alert>{error}</Alert>}{notice && <Alert success>{notice}</Alert>}
    {pageLoading ? <div className="directory-state" role="status">Loading administration data…</div> : <>
      <div className="admin-layout-grid">
        <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-kicker">SERVICE CENTRES</span><h2>Centre management</h2></div><span className="admin-count">{centres.length}</span></div>
          <label className="admin-field">Select centre<select value={selectedId} onChange={(event) => setSelectedId(event.target.value)}><option value="">Create a new centre</option>{centres.map((centre) => <option value={centre._id} key={centre._id}>{centre.name}{centre.isActive ? '' : ' (inactive)'}</option>)}</select></label>
          <form className="admin-form" onSubmit={selectedId ? editCentre : saveCentre}><h3>{selectedId ? 'Edit centre' : 'Create centre'}</h3>
            <label className="admin-field">Name<input required maxLength={120} value={centreForm.name} onChange={(e) => setCentreForm({ ...centreForm, name: e.target.value })} /></label>
            <label className="admin-field">Address<input required maxLength={300} value={centreForm.address} onChange={(e) => setCentreForm({ ...centreForm, address: e.target.value })} /></label>
            <label className="admin-field">Category<select required value={centreForm.category} onChange={(e) => setCentreForm({ ...centreForm, category: e.target.value })}>{categories.map((category) => <option key={category}>{category}</option>)}</select></label>
            <label className="admin-field">Contact number<input required maxLength={40} value={centreForm.contactNumber} onChange={(e) => setCentreForm({ ...centreForm, contactNumber: e.target.value })} /></label>
            <label className="admin-field">Description<textarea maxLength={1000} rows="3" value={centreForm.description} onChange={(e) => setCentreForm({ ...centreForm, description: e.target.value })} /></label>
            <div className="admin-button-row"><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : selectedId ? 'Save centre' : 'Create centre'}</button>{selectedId && <button type="button" className="button button-outline" disabled={busy} onClick={toggleCentre}>{selectedCentre?.isActive ? 'Deactivate' : 'Activate'}</button>}</div>
          </form>
        </section>

        <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-kicker">SERVICE CATALOGUE</span><h2>{selectedCentre ? selectedCentre.name : 'Choose a centre'}</h2></div></div>
          {!selectedId ? <p className="admin-empty">Select or create a centre to manage its services.</p> : servicesLoading ? <p className="admin-empty" role="status">Loading services…</p> : <>
            {services.length ? <div className="admin-service-list">{services.map((service) => <article className="admin-service-row" key={service._id}><div><strong>{service.name}</strong><span>~{service.averageServiceTime} min · {service.isActive ? 'Active' : 'Inactive'}</span><small>{service.description}</small></div><div className="admin-button-row"><button className="button button-outline" type="button" onClick={() => editService(service)}>Edit</button><button className="button button-outline" type="button" disabled={busy} onClick={() => toggleService(service)}>{service.isActive ? 'Deactivate' : 'Activate'}</button></div></article>)}</div> : <p className="admin-empty">No services yet. Add the first service below.</p>}
            {selectedCentre?.isActive && <form className="admin-form" onSubmit={saveService}><h3>{editingServiceId ? 'Edit service' : 'Add service'}</h3><label className="admin-field">Name<input required maxLength={120} value={serviceForm.name} onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })} /></label><label className="admin-field">Description<textarea maxLength={1000} rows="2" value={serviceForm.description} onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })} /></label><label className="admin-field">Average duration in minutes<input type="number" min="1" step="1" required value={serviceForm.averageServiceTime} onChange={(e) => setServiceForm({ ...serviceForm, averageServiceTime: Number(e.target.value) })} /></label><div className="admin-button-row"><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : editingServiceId ? 'Save service' : 'Add service'}</button>{editingServiceId && <button type="button" className="button button-outline" onClick={() => { setEditingServiceId(''); setServiceForm(emptyService); }}>Cancel edit</button>}</div></form>}
          </>}
        </section>
      </div>

      <div className="admin-layout-grid admin-lower-grid">
        <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-kicker">STAFF ACCESS</span><h2>Provision staff</h2></div></div>
          <form className="admin-form" onSubmit={provisionStaff}><label className="admin-field">Full name<input required maxLength={80} autoComplete="name" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} /></label><label className="admin-field">Email<input type="email" required maxLength={254} autoComplete="email" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} /></label><label className="admin-field">Temporary password<input type="password" required minLength={8} autoComplete="new-password" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} /></label><fieldset className="admin-centre-checks"><legend>Assigned active centres</legend>{activeCentres.length ? activeCentres.map((centre) => <label key={centre._id}><input type="checkbox" checked={staffForm.centreIds.includes(centre._id)} onChange={() => toggleStaffCentre(centre._id)} />{centre.name}</label>) : <p>Create an active centre before provisioning staff.</p>}</fieldset><button className="button button-primary" disabled={busy || !staffForm.centreIds.length || !activeCentres.length}>{busy ? 'Creating…' : 'Create staff account'}</button></form>
        </section>
        <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-kicker">STAFF ACCESS</span><h2>Pending requests</h2></div><span className="admin-count">{staff.filter((account) => account.staffStatus === 'pending').length}</span></div>
          {staff.filter((account) => account.staffStatus === 'pending').length ? <div className="admin-staff-list">{staff.filter((account) => account.staffStatus === 'pending').map((account) => <article className="admin-staff-row" key={account._id}><strong>{account.name}</strong><span>{account.email}</span><fieldset className="admin-centre-checks"><legend>Assign active centres before approval</legend>{activeCentres.length ? activeCentres.map((centre) => <label key={centre._id}><input type="checkbox" checked={(account.reviewCentreIds || []).includes(centre._id)} onChange={() => toggleRequestCentre(account._id, centre._id)} />{centre.name}</label>) : <p>Create an active centre before approving requests.</p>}</fieldset><div className="admin-button-row"><button className="button button-primary" disabled={busy || !(account.reviewCentreIds || []).length || !activeCentres.length} onClick={() => reviewStaff(account, 'approve')}>Approve</button><button className="button button-outline" disabled={busy} onClick={() => reviewStaff(account, 'reject')}>Reject</button></div></article>)}</div> : <p className="admin-empty">No staff requests are waiting for review.</p>}
        </section>
        <section className="admin-panel"><div className="admin-panel-heading"><div><span className="section-kicker">EXISTING ACCOUNTS</span><h2>Staff accounts</h2></div><span className="admin-count">{staff.filter((account) => account.staffStatus !== 'pending').length}</span></div>
          {staff.filter((account) => account.staffStatus !== 'pending').length ? <div className="admin-staff-list">{staff.filter((account) => account.staffStatus !== 'pending').map((account) => <article className="admin-staff-row" key={account._id || account.id}><strong>{account.name} · {account.staffStatus || 'approved'}</strong><span>{account.email}</span><small>{(account.assignedCentreIds || []).map((centre) => centre.name).join(', ') || 'No assigned centres'}</small></article>)}</div> : <p className="admin-empty">No staff accounts have been provisioned.</p>}
        </section>
      </div>
    </>}
  </section></AdminLayout>;
}
