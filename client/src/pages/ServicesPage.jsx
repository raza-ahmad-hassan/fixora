import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const ALL_CATEGORIES = [
  'All',
  'Plumbing',
  'Electrical Work',
  'AC Repair',
  'Painting',
  'Cleaning',
  'Carpentry',
  'Appliance Installation',
];

const TIME_SLOTS = [
  '09:00 - 11:00',
  '11:00 - 13:00',
  '13:00 - 15:00',
  '15:00 - 17:00',
  '17:00 - 19:00',
];

export default function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, notify, health } = useAuth();

  const [services, setServices] = useState([]);
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [viewMode, setViewMode] = useState('services');

  const [bookingService, setBookingService] = useState(null);
  const [bookingForm, setBookingForm] = useState({
    date: '',
    timeSlot: TIME_SLOTS[0],
    address: '',
    city: '',
    phone: '',
    notes: '',
    proposedPrice: '',
    paymentMethod: 'Cash on Service',
  });
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (query.trim()) qs.set('q', query.trim());
      if (category && category !== 'All') qs.set('category', category);

      const [svcData, provData] = await Promise.all([
        api.get(`/services?${qs.toString()}`),
        api.get(`/providers?${qs.toString()}`),
      ]);
      setServices(Array.isArray(svcData) ? svcData : []);
      setProviders(Array.isArray(provData) ? provData : []);
    } catch {
      setServices([]);
      setProviders([]);
    } finally {
      setLoading(false);
    }
  }, [query, category]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const applyCategory = (cat) => {
    setCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next);
  };

  const openBooking = (svc) => {
    if (!user) {
      notify('Please sign in to your Customer account to book a service.', 'info');
      navigate('/customer');
      return;
    }
    if (user.role !== 'customer') {
      notify('Only Customer accounts can submit booking requests.', 'error');
      return;
    }
    setBookingForm({
      date: '',
      timeSlot: TIME_SLOTS[0],
      address: user.address || '',
      city: user.city || '',
      phone: user.phone || '',
      notes: '',
      proposedPrice: '',
      paymentMethod: 'Cash on Service',
    });
    setBookingService(svc);
  };

  const submitBooking = async (e) => {
    e.preventDefault();
    setBookingSubmitting(true);
    try {
      const created = await api.post('/bookings', {
        serviceId: bookingService._id,
        ...bookingForm,
      });
      notify(`Booking confirmed! Reference: ${created.referenceId}`, 'success');
      setBookingService(null);
      navigate('/customer');
    } catch (err) {
      notify(err.message || 'Could not create booking.', 'error');
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div>
      <div className="section-head">
        <div>
          <h2>Browse Home Services &amp; Providers</h2>
          <p>Compare verified providers and agree on the final price directly with each other.</p>
        </div>
        <div className="tabs" style={{ border: 'none', marginBottom: 0, paddingBottom: 0 }}>
          <button
            className={`tab-btn ${viewMode === 'services' ? 'active' : ''}`}
            onClick={() => setViewMode('services')}
          >
            Services ({services.length})
          </button>
          <button
            className={`tab-btn ${viewMode === 'providers' ? 'active' : ''}`}
            onClick={() => setViewMode('providers')}
          >
            Providers ({providers.length})
          </button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
          <input
            className="input"
            style={{ flex: 1, minWidth: 220 }}
            placeholder="Search by service title, skill, or description..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button className="btn btn-outline" onClick={() => { setQuery(''); applyCategory('All'); }}>
            Reset Filters
          </button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {ALL_CATEGORIES.map((cat) => (
            <button
              key={cat}
              className={`chip ${category === cat ? 'active' : ''}`}
              style={
                category === cat
                  ? { background: 'var(--primary)', color: '#fff', borderColor: 'var(--primary)' }
                  : undefined
              }
              onClick={() => applyCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="card empty-state">Loading live listings...</div>
      ) : viewMode === 'services' ? (
        services.length === 0 ? (
          <div className="card empty-state">
            <h3>No services found</h3>
            <p>
              No demo services are preloaded. Register a Service Provider account and add services
              in the Provider Portal to see them here live.
            </p>
            <button className="btn" style={{ marginTop: 14 }} onClick={() => navigate('/provider')}>
              Go to Provider Portal
            </button>
          </div>
        ) : (
          <div className="grid-3">
            {services.map((svc) => (
              <div key={svc._id} className="service-card">
                <img
                  src={svc.image || '/images/service-plumbing.jpg'}
                  alt={svc.title}
                  className="service-card-img"
                />
                <div className="service-card-body">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="badge">{svc.category}</span>
                    <span className={`badge ${svc.provider?.verificationStatus || 'pending'}`}>
                      {svc.provider?.verificationStatus === 'approved' ? 'Verified' : 'Pending'}
                    </span>
                  </div>
                  <h3>{svc.title}</h3>
                  <p style={{ fontSize: 13.5 }}>{svc.description}</p>
                  <div style={{ fontSize: 12.5, color: 'var(--heading)', fontWeight: 500 }}>
                    By {svc.provider?.fullName || 'Provider'} • ★{' '}
                    {Number(svc.provider?.ratingAvg || 0).toFixed(1)} ({svc.provider?.ratingCount || 0})
                  </div>
                  <div className="service-meta">
                    <span className="price-tag">
                      {Number(svc.price) > 0 ? `Rs. ${Number(svc.price).toLocaleString()}` : 'Custom Quote'}
                    </span>
                    <button className="btn btn-sm" onClick={() => openBooking(svc)}>
                      Book Now
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : providers.length === 0 ? (
        <div className="card empty-state">
          <h3>No providers registered yet</h3>
          <p>Create a provider account from the Provider Portal to appear in this directory.</p>
        </div>
      ) : (
        <div className="grid-3">
          {providers.map((p) => (
            <div key={p._id} className="card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                <div className="avatar">
                  {(p.fullName || 'P')
                    .split(' ')
                    .map((n) => n[0])
                    .join('')
                    .slice(0, 2)
                    .toUpperCase()}
                </div>
                <div>
                  <h3 style={{ color: 'var(--heading)', fontSize: 16 }}>{p.fullName}</h3>
                  <div style={{ fontSize: 12.5, color: 'var(--text)' }}>
                    {p.serviceCategory || 'General'} • {p.city || 'City N/A'}
                  </div>
                </div>
              </div>
              <p style={{ fontSize: 13.5, marginBottom: 12 }}>
                {p.bio || 'Home service specialist on Fixora.'}
              </p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={`badge ${p.verificationStatus}`}>{p.verificationStatus}</span>
                <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--heading)' }}>
                  ★ {Number(p.ratingAvg || 0).toFixed(1)} ({p.completedJobs || 0} jobs)
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* BOOKING MODAL */}
      {bookingService && (
        <div className="modal-backdrop" onClick={() => setBookingService(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Book: {bookingService.title}</h3>
              <button className="hist-btn" onClick={() => setBookingService(null)}>✕</button>
            </div>
            <p style={{ fontSize: 13.5, marginBottom: 14 }}>
              Provider: <strong>{bookingService.provider?.fullName}</strong> • Pricing:{' '}
              <strong>
                {Number(bookingService.price) > 0
                  ? `Rs. ${Number(bookingService.price).toLocaleString()} (Negotiable)`
                  : 'Agreed directly with provider'}
              </strong>
            </p>
            <form onSubmit={submitBooking}>
              <div className="form-grid">
                <div className="form-group">
                  <label>Preferred Date</label>
                  <input
                    className="input"
                    type="date"
                    required
                    min={new Date().toISOString().split('T')[0]}
                    value={bookingForm.date}
                    onChange={(e) => setBookingForm((f) => ({ ...f, date: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Time Slot</label>
                  <select
                    className="select"
                    value={bookingForm.timeSlot}
                    onChange={(e) => setBookingForm((f) => ({ ...f, timeSlot: e.target.value }))}
                  >
                    {TIME_SLOTS.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label>City</label>
                  <input
                    className="input"
                    required
                    value={bookingForm.city}
                    onChange={(e) => setBookingForm((f) => ({ ...f, city: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Contact Phone</label>
                  <input
                    className="input"
                    required
                    value={bookingForm.phone}
                    onChange={(e) => setBookingForm((f) => ({ ...f, phone: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Service Address</label>
                <input
                  className="input"
                  required
                  value={bookingForm.address}
                  onChange={(e) => setBookingForm((f) => ({ ...f, address: e.target.value }))}
                />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label>Payment Method</label>
                  <select
                    className="select"
                    value={bookingForm.paymentMethod}
                    onChange={(e) => setBookingForm((f) => ({ ...f, paymentMethod: e.target.value }))}
                  >
                    <option>Cash on Service</option>
                    <option>Bank Transfer</option>
                    <option>Card on Arrival</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Your Offer / Budget (PKR, Optional)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={bookingForm.proposedPrice}
                    onChange={(e) => setBookingForm((f) => ({ ...f, proposedPrice: e.target.value }))}
                    placeholder="Decide with provider"
                  />
                </div>
              </div>
              <div className="form-group">
                <label>Notes (Optional)</label>
                <textarea
                  className="textarea"
                  value={bookingForm.notes}
                  onChange={(e) => setBookingForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Describe the issue or instructions..."
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setBookingService(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn" disabled={bookingSubmitting}>
                  {bookingSubmitting ? 'Booking...' : 'Confirm Booking'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
