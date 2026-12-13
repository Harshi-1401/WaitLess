import LandingPage from './pages/LandingPage.jsx';
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { LoginPage, RegisterPage } from './pages/AuthPages.jsx';
import { ServiceCentreDetailsPage, ServiceCentreListPage } from './pages/ServiceCentrePages.jsx';
import { BookTokenPage, BookingConfirmationPage, MyBookingsPage, QueueTrackingPage } from './pages/TokenPages.jsx';
import './styles/tokens.css';
import './styles/staff.css';
import './styles/admin.css';
import { StaffDashboardPage } from './pages/StaffPages.jsx';
import { AdminDashboardPage } from './pages/AdminPages.jsx';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/centres" element={<ServiceCentreListPage />} />
          <Route path="/centres/:id" element={<ServiceCentreDetailsPage />} />
          <Route path="/book-token" element={<BookTokenPage />} />
          <Route path="/bookings" element={<MyBookingsPage />} />
          <Route path="/bookings/:id" element={<QueueTrackingPage />} />
          <Route path="/booking-confirmation/:id" element={<BookingConfirmationPage />} />
          <Route path="/staff" element={<StaffDashboardPage />} />
          <Route path="/staff/queue/:serviceId" element={<StaffDashboardPage />} />
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="*" element={<main className="directory-page"><section className="shell token-page"><span className="section-kicker">PAGE NOT FOUND</span><h1>We couldn't find that page.</h1><Link className="button button-primary" to="/">Back to WaitLess</Link></section></main>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
