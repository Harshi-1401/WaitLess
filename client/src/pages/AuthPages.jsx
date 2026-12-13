import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { registerAccount } from '../services/authService.js';

function errorMessage(error) {
  return error.response?.data?.message || 'Something went wrong. Please try again.';
}

function AuthLayout({ title, description, children, footer }) {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link className="brand auth-brand" to="/"><span className="brand-mark">w.</span><span>waitless</span></Link>
        <p className="section-kicker">A LITTLE MORE LIVING</p>
        <h1>{title}</h1>
        <p className="auth-description">{description}</p>
        {children}
        <p className="auth-footer">{footer}</p>
        <Link className="auth-home" to="/">← Back to WaitLess</Link>
      </section>
      <div className="auth-side"><span className="auth-side-spark">✳</span><p>“Your spot is saved.<br />Your time is yours.”</p><span>Make room for what matters.</span></div>
    </main>
  );
}

export function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const user = await signIn(form);
      navigate(user.role === 'admin' ? '/admin' : user.role === 'staff' ? '/staff' : '/');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return <AuthLayout title="Welcome back." description="Sign in and get back to the good stuff." footer={<>New to WaitLess? <Link to="/register">Create an account</Link></>}>
    <form className="auth-form" onSubmit={handleSubmit}>
      <label>Email address<input type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
      <label>Password<input type="password" autoComplete="current-password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Your password" /></label>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <span>↗</span></button>
    </form>
  </AuthLayout>;
}

export function RegisterPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'customer' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await registerAccount(form);
      if (form.role === 'staff') {
        setNotice('Your staff registration is pending administrator approval. You can sign in after your request is approved.');
        return;
      }
      await signIn({ email: form.email, password: form.password });
      navigate('/');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return <AuthLayout title="Make yourself at home." description="Create an account and keep your day moving." footer={<>Already have an account? <Link to="/login">Sign in</Link></>}>
    <form className="auth-form" onSubmit={handleSubmit}>
      <label>Your name<input type="text" autoComplete="name" required maxLength={80} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Alex Morgan" /></label>
      <label>Email address<input type="email" autoComplete="email" required maxLength={254} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></label>
      <label>Password<input type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters" /></label>
      <label>Account type<select required value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value })}><option value="customer">Customer</option><option value="staff">Staff</option></select></label>
      {notice && <p className="auth-description" role="status">{notice}</p>}
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Creating account…' : 'Create account'} <span>↗</span></button>
    </form>
  </AuthLayout>;
}
