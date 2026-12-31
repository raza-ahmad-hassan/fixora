import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import AuthForm from '../components/AuthForm';

export default function CustomerPortal() {
  const { user, setUser, notify, health } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('bookings');
  const [bookings, setBookings] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [filter, setFilter] = useState('all');

  const [reviewBooking, setReviewBooking] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const [complaintForm, setComplaintForm] = useState({ subject: '', description: '', bookingId: '' });
  const [profileForm, setProfileForm] = useState({ fullName: '', phone: '', city: '', address: '' });

  const loadData = useCallback(async () => {
    if (!user || user.role !== 'customer' || !health.dbConnected) return;
    try {
      const [bData, cData] = await Promise.all([
        api.get('/bookings/mine'),
        api.get('/complaints/mine'),
      ]);
      setBookings(Array.isArray(bData) ? bData : []);
      setComplaints(Array.isArray(cData) ? cData : []);
    } catch {
      // silent
    }
  }, [user, health.dbConnected]);

  useEffect(() => {
    if (user) {
      setProfileForm({
        fullName: user.fullName || '',
        phone: user.phone || '',
        city: user.city || '',
        address: user.address || '',
      });
    }
    loadData();
  }, [user, loadData]);

  if (!user || user.role !== 'customer') {
    return (
      <AuthForm
        role="customer"
        title="Customer Portal"
        subtitle={
          user && user.role !== 'customer'
            ? `You are logged in as ${user.role}. Sign in with a Customer account to manage bookings.`
            : 'Sign in or create a Customer account to book services and track jobs.'
        }
      />
    );
  }

  const filteredBookings = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);

  const cancelBooking = async (id) => {
    try {
      await api.patch(`/bookings/${id}/cancel`, { reason: 'Cancelled by customer' });
      notify('Booking cancelled.', 'info');
      loadData();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const submitReview = async (e) => {
    e.preventDefault();
    try {
      await api.post('/reviews', {
        bookingId: reviewBooking._id,
        rating: reviewRating,
        comment: reviewComment,
      });
      notify('Thank you! Your review has been published.', 'success');
      setReviewBooking(null);
      setReviewRating(5);
      setReviewComment('');
      loadData();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const submitComplaint = async (e) => {
    e.preventDefault();
    try {
      await api.post('/complaints', complaintForm);
      notify('Complaint submitted to Fixora Admin.', 'success');
      setComplaintForm({ subject: '', description: '', bookingId: '' });
      loadData();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    try {
      const data = await api.put('/auth/profile', profileForm);
      setUser(data.user);
      notify('Profile updated!', 'success');
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const countBy = (st) => bookings.filter((b) => b.status === st).length;

  return (
    <div>
      <div className="section-head">
        <div>
          <h2>Welcome, {user.fullName}</h2>
          <p>Manage your home service bookings, reviews, profile, and support requests.</p>
        </div>
        <button className="btn" onClick={() => navigate('/services')}>
          + Book a Service
        </button>
      </div>

      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">Total Bookings</div>
          <div className="stat-value">{bookings.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending</div>
          <div className="stat-value">{countBy('pending')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Accepted</div>
          <div className="stat-value">{countBy('accepted')}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{countBy('completed')}</div>
        </div>
      </div>

      <div className="tabs">
        <button className={`tab-btn ${tab === 'bookings' ? 'active' : ''}`} onClick={() => setTab('bookings')}>
          My Bookings
        </button>
        <button className={`tab-btn ${tab === 'complaints' ? 'active' : ''}`} onClick={() => setTab('complaints')}>
          Complaints &amp; Support ({complaints.length})
        </button>
        <button className={`tab-btn ${tab === 'profile' ? 'active' : ''}`} onClick={() => setTab('profile')}>
          Profile Settings
        </button>
      </div>

      {tab === 'bookings' && (
        <div className="card">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {['all', 'pending', 'accepted', 'completed', 'cancelled', 'rejected'].map((st) => (
              <button
                key={st}
                className="chip"
                style={
                  filter === st
                    ? { background: 'var(--primary)', color: '#fff', borderColor: 'var(--primary)' }
                    : undefined
                }
                onClick={() => setFilter(st)}
              >
                {st.charAt(0).toUpperCase() + st.slice(1)}
              </button>
            ))}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="empty-state">
              <h3>No bookings found</h3>
              <p>Browse verified services and submit your first booking request.</p>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Service</th>
                    <th>Provider</th>
                    <th>Date &amp; Slot</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBookings.map((b) => (
                    <tr key={b._id}>
                      <td><code>{b.referenceId}</code></td>
                      <td><strong>{b.serviceTitle}</strong><br /><small>{b.category}</small></td>
                      <td>{b.provider?.fullName || 'Provider'}</td>
                      <td>{b.date}<br /><small>{b.timeSlot}</small></td>
                      <td>Rs. {Number(b.price).toLocaleString()}</td>
                      <td><span className={`badge ${b.status}`}>{b.status}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {['pending', 'accepted'].includes(b.status) && (
                            <button className="btn btn-danger btn-sm" onClick={() => cancelBooking(b._id)}>
                              Cancel
                            </button>
                          )}
                          {b.status === 'completed' && !b.reviewed && (
                            <button
                              className="btn btn-sm"
                              onClick={() => setReviewBooking(b)}
                            >
                              Write Review
                            </button>
                          )}
                          {b.reviewed && <span className="badge completed">Reviewed</span>}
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

      {tab === 'complaints' && (
        <div className="grid-2">
          <div className="card">
            <h3 style={{ color: 'var(--heading)', marginBottom: 14 }}>Submit a Complaint</h3>
            <form onSubmit={submitComplaint}>
              <div className="form-group">
                <label>Related Booking (Optional)</label>
                <select
                  className="select"
                  value={complaintForm.bookingId}
                  onChange={(e) => setComplaintForm((f) => ({ ...f, bookingId: e.target.value }))}
                >
                  <option value="">General issue</option>
                  {bookings.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.referenceId} — {b.serviceTitle}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label>Subject</label>
                <input
                  className="input"
                  required
                  value={complaintForm.subject}
                  onChange={(e) => setComplaintForm((f) => ({ ...f, subject: e.target.value }))}
                  placeholder="Short summary of the issue"
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  className="textarea"
                  required
                  value={complaintForm.description}
                  onChange={(e) => setComplaintForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Provide details so Admin can resolve this quickly..."
                />
              </div>
              <button className="btn" type="submit">Submit Complaint</button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ color: 'var(--heading)', marginBottom: 14 }}>My Submitted Complaints</h3>
            {complaints.length === 0 ? (
              <p>No complaints submitted.</p>
            ) : (
              complaints.map((c) => (
                <div
                  key={c._id}
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    border: '1px solid var(--border)',
                    marginBottom: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <strong style={{ color: 'var(--heading)' }}>{c.subject}</strong>
                    <span className={`badge ${c.status}`}>{c.status.replace('_', ' ')}</span>
                  </div>
                  <p style={{ fontSize: 13 }}>{c.description}</p>
                  {c.resolutionNote && (
                    <div className="alert success" style={{ marginTop: 8, marginBottom: 0 }}>
                      Admin Resolution: {c.resolutionNote}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'profile' && (
        <div className="card" style={{ maxWidth: 640 }}>
          <h3 style={{ color: 'var(--heading)', marginBottom: 16 }}>Customer Profile</h3>
          <form onSubmit={saveProfile}>
            <div className="form-group">
              <label>Full Name</label>
              <input
                className="input"
                required
                value={profileForm.fullName}
                onChange={(e) => setProfileForm((f) => ({ ...f, fullName: e.target.value }))}
              />
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label>Phone</label>
                <input
                  className="input"
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>City</label>
                <input
                  className="input"
                  value={profileForm.city}
                  onChange={(e) => setProfileForm((f) => ({ ...f, city: e.target.value }))}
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
            <button className="btn" type="submit">Save Changes</button>
          </form>
        </div>
      )}

      {reviewBooking && (
        <div className="modal-backdrop" onClick={() => setReviewBooking(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Review: {reviewBooking.serviceTitle}</h3>
              <button className="hist-btn" onClick={() => setReviewBooking(null)}>✕</button>
            </div>
            <form onSubmit={submitReview}>
              <div className="form-group">
                <label>Rating</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      type="button"
                      key={star}
                      className="btn btn-sm"
                      style={{
                        background: star <= reviewRating ? '#f59e0b' : 'var(--bg)',
                        color: star <= reviewRating ? '#fff' : 'var(--text)',
                      }}
                      onClick={() => setReviewRating(star)}
                    >
                      {star} ★
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Your Feedback</label>
                <textarea
                  className="textarea"
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your experience with this service provider..."
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setReviewBooking(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn">Submit Review</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
