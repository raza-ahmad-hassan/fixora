import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import AuthForm from '../components/AuthForm';

const CATEGORIES = [
  'Plumbing',
  'Electrical Work',
  'AC Repair',
  'Painting',
  'Cleaning',
  'Carpentry',
  'Appliance Installation',
];

export default function ProviderPortal() {
  const { user, setUser, notify, health } = useAuth();
  const [tab, setTab] = useState('bookings');
  const [services, setServices] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [payments, setPayments] = useState({
    summary: { todayEarned: 0, monthEarned: 0, totalEarned: 0, pendingValue: 0, completedCount: 0 },
    dailyStatement: [],
    monthlyStatement: [],
    transactions: [],
  });
  const [statementView, setStatementView] = useState('daily');

  const [serviceForm, setServiceForm] = useState({
    title: '',
    category: 'Plumbing',
    description: '',
    price: '',
    duration: '1-2 hours',
    city: '',
    status: 'active',
  });
  const [editingServiceId, setEditingServiceId] = useState(null);
  const [availability, setAvailability] = useState([]);
  const [profileForm, setProfileForm] = useState({
    fullName: '',
    phone: '',
    city: '',
    address: '',
    serviceCategory: '',
    experience: 0,
    bio: '',
  });

  const loadData = useCallback(async () => {
    if (!user || user.role !== 'provider' || !health.dbConnected) return;
    try {
      const [sData, bData, rData, pData] = await Promise.all([
        api.get('/services/mine'),
        api.get('/bookings/provider'),
        api.get(`/reviews?providerId=${user._id}&includeHidden=true`),
        api.get('/bookings/provider/payments'),
      ]);
      setServices(Array.isArray(sData) ? sData : []);
      setBookings(Array.isArray(bData) ? bData : []);
      setReviews(Array.isArray(rData) ? rData : []);
      if (pData && pData.summary) setPayments(pData);
    } catch {
      // silent
    }
  }, [user, health.dbConnected]);

  useEffect(() => {
    if (user && user.role === 'provider') {
      setAvailability(user.availability || []);
      setProfileForm({
        fullName: user.fullName || '',
        phone: user.phone || '',
        city: user.city || '',
        address: user.address || '',
        serviceCategory: user.serviceCategory || 'Plumbing',
        experience: user.experience || 0,
        bio: user.bio || '',
      });
      setServiceForm((f) => ({ ...f, city: user.city || '', category: user.serviceCategory || 'Plumbing' }));
    }
    loadData();
  }, [user, loadData]);

  if (!user || user.role !== 'provider') {
    return (
      <AuthForm
        role="provider"
        title="Service Provider Portal"
        subtitle={
          user && user.role !== 'provider'
            ? `You are logged in as ${user.role}. Sign in with a Provider account to manage services.`
            : 'Register or sign in as a Fixora Service Provider to list services and accept bookings.'
        }
      />
    );
  }

  const updateBookingStatus = async (id, status, currentPrice = 0) => {
    try {
      let agreedPrice;
      if (status === 'completed') {
        const entered = window.prompt(
          'Enter final agreed payment amount in PKR (leave blank to keep current):',
          currentPrice > 0 ? String(currentPrice) : ''
        );
        if (entered === null) return;
        if (entered.trim() !== '') agreedPrice = Number(entered);
      }
      await api.patch(`/bookings/${id}/status`, { status, agreedPrice });
      notify(`Booking marked as ${status}.`, 'success');
      loadData();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const downloadStatementCsv = () => {
    const rows =
      statementView === 'daily'
        ? [['Date', 'Completed Jobs', 'Amount (PKR)'], ...payments.dailyStatement.map((d) => [d.date, d.jobs, d.amount])]
        : statementView === 'monthly'
          ? [['Month', 'Completed Jobs', 'Amount (PKR)'], ...payments.monthlyStatement.map((m) => [m.month, m.jobs, m.amount])]
          : [['Ref', 'Date', 'Customer', 'Service', 'Payment Method', 'Status', 'Amount (PKR)'], ...payments.transactions.map((t) => [t.referenceId, t.date, t.customerName, t.serviceTitle, t.paymentMethod, t.status, t.amount])];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fixora-provider-${statementView}-statement.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const saveService = async (e) => {
    e.preventDefault();
    try {
      if (editingServiceId) {
        await api.put(`/services/${editingServiceId}`, {
          ...serviceForm,
          price: Number(serviceForm.price),
        });
        notify('Service updated!', 'success');
      } else {
        await api.post('/services', {
          ...serviceForm,
          price: Number(serviceForm.price),
        });
        notify('New service published live!', 'success');
      }
      setEditingServiceId(null);
      setServiceForm({
        title: '',
        category: user.serviceCategory || 'Plumbing',
        description: '',
        price: '',
        duration: '1-2 hours',
        city: user.city || '',
        status: 'active',
      });
      loadData();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const editService = (svc) => {
    setEditingServiceId(svc._id);
    setServiceForm({
      title: svc.title,
      category: svc.category,
      description: svc.description,
      price: svc.price,
      duration: svc.duration || '1-2 hours',
      city: svc.city || '',
      status: svc.status,
    });
  };

  const deleteService = async (id) => {
    try {
      await api.delete(`/services/${id}`);
      notify('Service deleted.', 'info');
      loadData();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const saveAvailability = async () => {
    try {
      const data = await api.put('/providers/availability', { availability });
      setUser(data.user);
      notify('Weekly availability saved!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const data = await api.put('/auth/profile', profileForm);
      setUser(data.user);
      notify('Provider profile updated!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const completedCount = bookings.filter((b) => b.status === 'completed').length;

  return (
    <div>
      <div className="section-head">
        <div>
          <h2>Provider Dashboard — {user.fullName}</h2>
          <p>
            Verification Status:{' '}
            <span className={`badge ${user.verificationStatus}`}>{user.verificationStatus}</span>
          </p>
        </div>
      </div>

      {user.verificationStatus === 'pending' && (
        <div className="alert info">
          Your provider account is awaiting Admin verification. You can already add your services
          and availability schedule.
        </div>
      )}

      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">Listed Services</div>
          <div className="stat-value">{services.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending Requests</div>
          <div className="stat-value">{pendingCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Jobs</div>
          <div className="stat-value">{completedCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Average Rating</div>
          <div className="stat-value">★ {Number(user.ratingAvg || 0).toFixed(1)}</div>
          <div className="stat-sub">{reviews.length} review(s)</div>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab-btn ${tab === 'bookings' ? 'active' : ''}`} onClick={() => setTab('bookings')}>
          Booking Requests ({bookings.length})
        </button>
        <button className={`tab-btn ${tab === 'services' ? 'active' : ''}`} onClick={() => setTab('services')}>
          Manage Services ({services.length})
        </button>
        <button className={`tab-btn ${tab === 'payments' ? 'active' : ''}`} onClick={() => setTab('payments')}>
          Payments &amp; Statements
        </button>
        <button className={`tab-btn ${tab === 'availability' ? 'active' : ''}`} onClick={() => setTab('availability')}>
          Weekly Availability
        </button>
        <button className={`tab-btn ${tab === 'reviews' ? 'active' : ''}`} onClick={() => setTab('reviews')}>
          Reviews ({reviews.length})
        </button>
        <button className={`tab-btn ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>
          Profile
        </button>
      </div>

      {tab === 'bookings' && (
        <div className="card">
          {bookings.length === 0 ? (
            <div className="empty-state">
              <h3>No booking requests yet</h3>
              <p>When customers book your services, they will appear here instantly.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Customer</th>
                    <th>Service</th>
                    <th>Date &amp; Slot</th>
                    <th>Address</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b._id}>
                      <td><code>{b.referenceId}</code></td>
                      <td><strong>{b.customer?.fullName}</strong><br /><small>{b.phone || b.customer?.phone}</small></td>
                      <td>{b.serviceTitle}<br /><small>{Number(b.price) > 0 ? `Rs. ${Number(b.price).toLocaleString()}` : 'Custom Quote'}</small></td>
                      <td>{b.date}<br /><small>{b.timeSlot}</small></td>
                      <td>{b.address}, {b.city}</td>
                      <td><span className={`badge ${b.status}`}>{b.status}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {b.status === 'pending' && (
                            <>
                              <button className="btn btn-success btn-sm" onClick={() => updateBookingStatus(b._id, 'accepted')}>
                                Accept
                              </button>
                              <button className="btn btn-danger btn-sm" onClick={() => updateBookingStatus(b._id, 'rejected')}>
                                Reject
                              </button>
                            </>
                          )}
                          {b.status === 'accepted' && (
                            <button className="btn btn-sm" onClick={() => updateBookingStatus(b._id, 'completed', b.agreedPrice || b.proposedPrice || b.price)}>
                              Mark Completed
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'services' && (
        <div className="grid-2">
          <div className="card">
            <h3 style={{ color: 'var(--heading)', marginBottom: 14 }}>
              {editingServiceId ? 'Edit Service' : 'Add New Service'}
            </h3>
            <form onSubmit={saveService}>
              <div className="form-group">
                <label>Service Title</label>
                <input
                  className="input"
                  required
                  value={serviceForm.title}
                  onChange={(e) => setServiceForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Split AC Master Servicing"
                />
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label>Category</label>
                  <select
                    className="select"
                    value={serviceForm.category}
                    onChange={(e) => setServiceForm((f) => ({ ...f, category: e.target.value }))}
                  >
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Estimated Price (PKR, Optional)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    value={serviceForm.price}
                    onChange={(e) => setServiceForm((f) => ({ ...f, price: e.target.value }))}
                    placeholder="Leave blank for custom quote"
                  />
                </div>
              </div>
              <div className="form-grid">
                <div className="form-group">
                  <label>Duration</label>
                  <input
                    className="input"
                    value={serviceForm.duration}
                    onChange={(e) => setServiceForm((f) => ({ ...f, duration: e.target.value }))}
                  />
                </div>
                <div className="form-group">
                  <label>Status</label>
                  <select
                    className="select"
                    value={serviceForm.status}
                    onChange={(e) => setServiceForm((f) => ({ ...f, status: e.target.value }))}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  className="textarea"
                  required
                  value={serviceForm.description}
                  onChange={(e) => setServiceForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="What is included in this service?"
                />
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                <button className="btn" type="submit">
                  {editingServiceId ? 'Update Service' : 'Publish Service'}
                </button>
                {editingServiceId && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      setEditingServiceId(null);
                      setServiceForm({
                        title: '',
                        category: 'Plumbing',
                        description: '',
                        price: '',
                        duration: '1-2 hours',
                        city: user.city || '',
                        status: 'active',
                      });
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="card">
            <h3 style={{ color: 'var(--heading)', marginBottom: 14 }}>Your Published Services</h3>
            {services.length === 0 ? (
              <p>No services added yet.</p>
            ) : (
              services.map((s) => (
                <div
                  key={s._id}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    marginBottom: 12,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <strong style={{ color: 'var(--heading)' }}>{s.title}</strong>
                    <span className={`badge ${s.status}`}>{s.status}</span>
                  </div>
                  <div style={{ fontSize: 13, marginBottom: 8 }}>
                    {s.category} •{' '}
                    <strong>
                      {Number(s.price) > 0 ? `Rs. ${Number(s.price).toLocaleString()}` : 'Custom Quote'}
                    </strong>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button className="btn btn-outline btn-sm" onClick={() => editService(s)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => deleteService(s._id)}>Delete</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'payments' && (
        <div>
          <div className="grid-4" style={{ marginBottom: 20 }}>
            <div className="stat-card">
              <div className="stat-label">Today&apos;s Payment</div>
              <div className="stat-value">Rs. {Number(payments.summary.todayEarned || 0).toLocaleString()}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">This Month&apos;s Payment</div>
              <div className="stat-value">Rs. {Number(payments.summary.monthEarned || 0).toLocaleString()}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Earned</div>
              <div className="stat-value">Rs. {Number(payments.summary.totalEarned || 0).toLocaleString()}</div>
              <div className="stat-sub">{payments.summary.completedCount || 0} completed job(s)</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Pending / Upcoming</div>
              <div className="stat-value">Rs. {Number(payments.summary.pendingValue || 0).toLocaleString()}</div>
            </div>
          </div>

          <div className="card">
            <div className="section-head" style={{ marginBottom: 14 }}>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  className={`tab-btn ${statementView === 'daily' ? 'active' : ''}`}
                  onClick={() => setStatementView('daily')}
                >
                  Daily Statement
                </button>
                <button
                  className={`tab-btn ${statementView === 'monthly' ? 'active' : ''}`}
                  onClick={() => setStatementView('monthly')}
                >
                  Monthly Statement
                </button>
                <button
                  className={`tab-btn ${statementView === 'transactions' ? 'active' : ''}`}
                  onClick={() => setStatementView('transactions')}
                >
                  All Transactions
                </button>
              </div>
              <button className="btn btn-outline btn-sm" onClick={downloadStatementCsv}>
                Download CSV
              </button>
            </div>

            {statementView === 'daily' && (
              payments.dailyStatement.length === 0 ? (
                <div className="empty-state">
                  <h3>No daily earnings recorded yet</h3>
                  <p>Completed jobs with agreed payments will automatically appear in your daily statement.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Completed Jobs</th>
                        <th>Total Earned</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.dailyStatement.map((d) => (
                        <tr key={d.date}>
                          <td><strong>{d.date}</strong></td>
                          <td>{d.jobs}</td>
                          <td><strong>Rs. {Number(d.amount).toLocaleString()}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {statementView === 'monthly' && (
              payments.monthlyStatement.length === 0 ? (
                <div className="empty-state">
                  <h3>No monthly earnings recorded yet</h3>
                  <p>Your monthly payment totals will appear automatically as you complete jobs.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Month</th>
                        <th>Completed Jobs</th>
                        <th>Total Earned</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.monthlyStatement.map((m) => (
                        <tr key={m.month}>
                          <td><strong>{m.month}</strong></td>
                          <td>{m.jobs}</td>
                          <td><strong>Rs. {Number(m.amount).toLocaleString()}</strong></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}

            {statementView === 'transactions' && (
              payments.transactions.length === 0 ? (
                <div className="empty-state">
                  <h3>No transactions yet</h3>
                  <p>All customer bookings and payments will be listed here.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Ref</th>
                        <th>Date</th>
                        <th>Customer</th>
                        <th>Service</th>
                        <th>Method</th>
                        <th>Status</th>
                        <th>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.transactions.map((t) => (
                        <tr key={t._id}>
                          <td><code>{t.referenceId}</code></td>
                          <td>{t.date}</td>
                          <td>{t.customerName}</td>
                          <td>{t.serviceTitle}</td>
                          <td>{t.paymentMethod}</td>
                          <td><span className={`badge ${t.status}`}>{t.status}</span></td>
                          <td>
                            <strong>
                              {Number(t.amount) > 0 ? `Rs. ${Number(t.amount).toLocaleString()}` : 'Custom Quote'}
                            </strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {tab === 'availability' && (
        <div className="card">
          <div className="section-head">
            <div>
              <h3>Weekly Availability Schedule</h3>
              <p>Toggle the days you accept bookings.</p>
            </div>
            <button className="btn" onClick={saveAvailability}>Save Schedule</button>
          </div>
          {availability.map((d, idx) => (
            <div
              key={d.day}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '12px 0',
                borderBottom: '1px solid var(--border)',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontWeight: 600, color: 'var(--heading)' }}>
                <input
                  type="checkbox"
                  checked={d.available}
                  onChange={(e) => {
                    const next = [...availability];
                    next[idx] = {
                      ...d,
                      available: e.target.checked,
                      slots: e.target.checked && (!d.slots || d.slots.length === 0)
                        ? [{ start: '09:00', end: '17:00' }]
                        : d.slots,
                    };
                    setAvailability(next);
                  }}
                />
                {d.day}
              </label>
              {d.available ? (
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    type="time"
                    className="input"
                    style={{ width: 130 }}
                    value={d.slots?.[0]?.start || '09:00'}
                    onChange={(e) => {
                      const next = [...availability];
                      next[idx] = { ...d, slots: [{ start: e.target.value, end: d.slots?.[0]?.end || '17:00' }] };
                      setAvailability(next);
                    }}
                  />
                  <span>to</span>
                  <input
                    type="time"
                    className="input"
                    style={{ width: 130 }}
                    value={d.slots?.[0]?.end || '17:00'}
                    onChange={(e) => {
                      const next = [...availability];
                      next[idx] = { ...d, slots: [{ start: d.slots?.[0]?.start || '09:00', end: e.target.value }] };
                      setAvailability(next);
                    }}
                  />
                </div>
              ) : (
                <span className="badge inactive">Unavailable</span>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'reviews' && (
        <div className="card">
          <h3 style={{ color: 'var(--heading)', marginBottom: 14 }}>Customer Reviews</h3>
          {reviews.length === 0 ? (
            <p>No reviews received yet.</p>
          ) : (
            reviews.map((r) => (
              <div
                key={r._id}
                style={{ padding: 14, borderBottom: '1px solid var(--border)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <strong style={{ color: 'var(--heading)' }}>
                    {r.customer?.fullName || 'Customer'} — {r.serviceTitle}
                  </strong>
                  <span style={{ color: '#f59e0b', fontWeight: 700 }}>{'★'.repeat(r.rating)}</span>
                </div>
                <p style={{ fontSize: 13.5 }}>{r.comment}</p>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'profile' && (
        <div className="card" style={{ maxWidth: 680 }}>
          <h3 style={{ color: 'var(--heading)', marginBottom: 16 }}>Provider Profile</h3>
          <form onSubmit={saveProfile}>
            <div className="form-grid">
              <div className="form-group">
                <label>Full Name</label>
                <input
                  className="input"
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm((f) => ({ ...f, fullName: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Phone</label>
                <input
                  className="input"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label>City</label>
                <input
                  className="input"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm((f) => ({ ...f, city: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Experience (Years)</label>
                <input
                  className="input"
                  type="number"
                  min="0"
                  value={profileForm.experience}
                  onChange={(e) => setProfileForm((f) => ({ ...f, experience: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div className="form-group">
              <label>Address</label>
              <input
                className="input"
                value={profileForm.address}
                onChange={(e) => setProfileForm((f) => ({ ...f, address: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label>Bio</label>
              <textarea
                className="textarea"
                value={profileForm.bio}
                onChange={(e) => setProfileForm((f) => ({ ...f, bio: e.target.value }))}
              />
            </div>
            <button className="btn" type="submit">Save Profile</button>
          </form>
        </div>
      )}
    </div>
  );
}
