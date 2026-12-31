import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import AuthForm from '../components/AuthForm';
import FormattedText from '../components/FormattedText';

const QUICK_PROMPTS = [
  'Give me a daily summary',
  'Which providers need verification?',
  'Show pending bookings',
  'Show open complaints',
  'What should I prioritize next?',
];

export default function AdminPortal() {
  const { user, notify, health } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [tab, setTab] = useState(searchParams.get('tab') || 'overview');

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [complaints, setComplaints] = useState([]);

  const [catForm, setCatForm] = useState({ name: '', description: '', startingPrice: 1500 });
  const [userSearch, setUserSearch] = useState('');

  // Admin AI Chatbot state
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: "Hello Admin! I'm your **Fixora AI Assistant**, connected directly to your live MongoDB database. Ask me about pending provider verifications, bookings, complaints, top-rated providers, or what you should prioritize next.",
      suggestions: QUICK_PROMPTS,
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab) setTab(paramTab);
  }, [searchParams]);

  const switchTab = (next) => {
    setTab(next);
    setSearchParams(next === 'overview' ? {} : { tab: next });
  };

  const loadAll = useCallback(async () => {
    if (!user || user.role !== 'admin' || !health.dbConnected) return;
    try {
      const [st, us, ca, bk, rv, cp] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users'),
        api.get('/categories'),
        api.get('/bookings'),
        api.get('/reviews?includeHidden=true'),
        api.get('/complaints'),
      ]);
      setStats(st);
      setUsers(Array.isArray(us) ? us : []);
      setCategories(Array.isArray(ca) ? ca : []);
      setBookings(Array.isArray(bk) ? bk : []);
      setReviews(Array.isArray(rv) ? rv : []);
      setComplaints(Array.isArray(cp) ? cp : []);
    } catch {
      // silent
    }
  }, [user, health.dbConnected]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!user || user.role !== 'admin') {
    return (
      <AuthForm
        role="admin"
        title="Admin Portal"
        subtitle={
          user && user.role !== 'admin'
            ? `You are logged in as ${user.role}. Sign in with an Admin account to access the control panel.`
            : 'Sign in with your Admin account or register the first Fixora Admin account (no demo credentials).'
        }
      />
    );
  }

  const verifyProvider = async (id, verificationStatus) => {
    try {
      await api.patch(`/admin/providers/${id}/verification`, { verificationStatus });
      notify(`Provider ${verificationStatus}.`, 'success');
      loadAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleUserStatus = async (u) => {
    try {
      const next = u.status === 'active' ? 'inactive' : 'active';
      await api.patch(`/admin/users/${u._id}/status`, { status: next });
      notify(`Account set to ${next}.`, 'info');
      loadAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const addCategory = async (e) => {
    e.preventDefault();
    try {
      await api.post('/categories', {
        ...catForm,
        startingPrice: Number(catForm.startingPrice) || 1500,
      });
      notify('Category created!', 'success');
      setCatForm({ name: '', description: '', startingPrice: 1500 });
      loadAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteCategory = async (id) => {
    try {
      await api.delete(`/categories/${id}`);
      notify('Category removed.', 'info');
      loadAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const updateBooking = async (id, status) => {
    try {
      await api.patch(`/bookings/${id}/admin-status`, { status });
      notify(`Booking set to ${status}.`, 'success');
      loadAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const toggleReviewHide = async (id) => {
    try {
      await api.patch(`/reviews/${id}/toggle-hide`, {});
      notify('Review visibility updated.', 'info');
      loadAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const deleteReview = async (id) => {
    try {
      await api.delete(`/reviews/${id}`);
      notify('Review deleted.', 'info');
      loadAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const updateComplaint = async (id, status) => {
    const resolutionNote = window.prompt(`Optional resolution note for status "${status}":`, '');
    if (resolutionNote === null) return;
    try {
      await api.patch(`/complaints/${id}`, { status, resolutionNote });
      notify(`Complaint marked ${status.replace('_', ' ')}.`, 'success');
      loadAll();
    } catch (err) {
      notify(err.message, 'error');
    }
  };

  const sendChat = async (textOverride) => {
    const text = (textOverride ?? chatInput).trim();
    if (!text || chatLoading) return;
    setChatInput('');
    setMessages((prev) => [...prev, { role: 'user', text }]);
    setChatLoading(true);
    try {
      const data = await api.post('/admin/assistant', { message: text });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.reply,
          suggestions: data.suggestions || [],
          source: data.source,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Error: ${err.message}` },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.fullName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="section-head">
        <div>
          <h2>Fixora Admin Control Center</h2>
          <p>Oversee users, verify providers, manage categories, bookings, reviews, disputes, and use the AI Assistant.</p>
        </div>
        <button
          className="btn"
          style={{ background: 'var(--purple)' }}
          onClick={() => switchTab('assistant')}
        >
          🤖 Open AI Assistant
        </button>
      </div>

      <div className="grid-4" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-label">Customers / Providers</div>
          <div className="stat-value">
            {stats?.totalCustomers ?? 0} / {stats?.totalProviders ?? 0}
          </div>
          <div className="stat-sub">{stats?.pendingProviders ?? 0} pending verification</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Bookings</div>
          <div className="stat-value">{stats?.totalBookings ?? 0}</div>
          <div className="stat-sub">{stats?.pendingBookings ?? 0} pending • {stats?.completedBookings ?? 0} completed</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Value</div>
          <div className="stat-value">Rs. {Number(stats?.completedRevenue || 0).toLocaleString()}</div>
          <div className="stat-sub">{stats?.activeServices ?? 0} active services</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Open Complaints</div>
          <div className="stat-value">{stats?.openComplaints ?? 0}</div>
          <div className="stat-sub">{stats?.totalReviews ?? 0} total reviews</div>
        </div>
      </div>

      <div className="tabs">
        {[
          ['overview', 'Overview'],
          ['users', `Users & Providers (${users.length})`],
          ['categories', `Categories (${categories.length})`],
          ['bookings', `Bookings (${bookings.length})`],
          ['reviews', `Reviews (${reviews.length})`],
          ['complaints', `Complaints (${complaints.length})`],
          ['assistant', '🤖 AI Assistant'],
        ].map(([key, label]) => (
          <button
            key={key}
            className={`tab-btn ${tab === key ? 'active' : ''}`}
            onClick={() => switchTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid-2">
          <div className="card">
            <h3 style={{ color: 'var(--heading)', marginBottom: 12 }}>Pending Provider Verifications</h3>
            {users.filter((u) => u.role === 'provider' && u.verificationStatus === 'pending').length === 0 ? (
              <p>No providers awaiting verification.</p>
            ) : (
              users
                .filter((u) => u.role === 'provider' && u.verificationStatus === 'pending')
                .map((p) => (
                  <div
                    key={p._id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '10px 0',
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <strong style={{ color: 'var(--heading)' }}>{p.fullName}</strong>
                      <div style={{ fontSize: 12.5 }}>{p.serviceCategory} • {p.email}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn btn-success btn-sm" onClick={() => verifyProvider(p._id, 'approved')}>
                        Approve
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => verifyProvider(p._id, 'rejected')}>
                        Reject
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>

          <div className="card">
            <h3 style={{ color: 'var(--heading)', marginBottom: 12 }}>Admin AI Assistant</h3>
            <p style={{ fontSize: 14, marginBottom: 14 }}>
              Need a quick summary of platform activity, pending verifications, open complaints,
              or next recommended actions? Ask the Fixora AI Assistant.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {QUICK_PROMPTS.slice(0, 3).map((q) => (
                <button
                  key={q}
                  className="chip"
                  onClick={() => {
                    switchTab('assistant');
                    sendChat(q);
                  }}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="card">
          <input
            className="input"
            style={{ maxWidth: 360, marginBottom: 16 }}
            placeholder="Search name, email, or role..."
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
          />
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Verification</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u._id}>
                    <td><strong>{u.fullName}</strong></td>
                    <td>{u.email}</td>
                    <td><span className="badge">{u.role}</span></td>
                    <td><span className={`badge ${u.status}`}>{u.status}</span></td>
                    <td>
                      {u.role === 'provider' ? (
                        <span className={`badge ${u.verificationStatus}`}>{u.verificationStatus}</span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {u.role === 'provider' && u.verificationStatus !== 'approved' && (
                          <button className="btn btn-success btn-sm" onClick={() => verifyProvider(u._id, 'approved')}>
                            Verify
                          </button>
                        )}
                        {u.role === 'provider' && u.verificationStatus === 'pending' && (
                          <button className="btn btn-danger btn-sm" onClick={() => verifyProvider(u._id, 'rejected')}>
                            Reject
                          </button>
                        )}
                        {u._id !== user._id && (
                          <button className="btn btn-outline btn-sm" onClick={() => toggleUserStatus(u)}>
                            {u.status === 'active' ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'categories' && (
        <div className="grid-2">
          <div className="card">
            <h3 style={{ color: 'var(--heading)', marginBottom: 14 }}>Add Category</h3>
            <form onSubmit={addCategory}>
              <div className="form-group">
                <label>Category Name</label>
                <input
                  className="input"
                  required
                  value={catForm.name}
                  onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Plumbing"
                />
              </div>
              <div className="form-group">
                <label>Starting Price (PKR)</label>
                <input
                  className="input"
                  type="number"
                  min="0"
                  value={catForm.startingPrice}
                  onChange={(e) => setCatForm((f) => ({ ...f, startingPrice: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  className="textarea"
                  value={catForm.description}
                  onChange={(e) => setCatForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <button className="btn" type="submit">Add Category</button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ color: 'var(--heading)', marginBottom: 14 }}>Existing Categories</h3>
            {categories.length === 0 ? (
              <p>No categories created yet.</p>
            ) : (
              categories.map((c) => (
                <div
                  key={c._id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 0',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <div>
                    <strong style={{ color: 'var(--heading)' }}>{c.name}</strong>
                    <div style={{ fontSize: 12.5 }}>From Rs. {Number(c.startingPrice || 0).toLocaleString()}</div>
                  </div>
                  <button className="btn btn-danger btn-sm" onClick={() => deleteCategory(c._id)}>
                    Delete
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'bookings' && (
        <div className="card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Ref</th>
                  <th>Customer</th>
                  <th>Provider</th>
                  <th>Service</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Admin Action</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b._id}>
                    <td><code>{b.referenceId}</code></td>
                    <td>{b.customer?.fullName}</td>
                    <td>{b.provider?.fullName}</td>
                    <td>{b.serviceTitle}</td>
                    <td>Rs. {Number(b.price).toLocaleString()}</td>
                    <td><span className={`badge ${b.status}`}>{b.status}</span></td>
                    <td>
                      <select
                        className="select"
                        style={{ width: 135, padding: '6px 8px' }}
                        value={b.status}
                        onChange={(e) => updateBooking(b._id, e.target.value)}
                      >
                        <option value="pending">pending</option>
                        <option value="accepted">accepted</option>
                        <option value="completed">completed</option>
                        <option value="rejected">rejected</option>
                        <option value="cancelled">cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="card">
          {reviews.length === 0 ? (
            <p>No reviews yet.</p>
          ) : (
            reviews.map((r) => (
              <div
                key={r._id}
                style={{
                  padding: 14,
                  borderBottom: '1px solid var(--border)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                  alignItems: 'center',
                }}
              >
                <div>
                  <strong style={{ color: 'var(--heading)' }}>
                    {r.customer?.fullName} → {r.provider?.fullName} ({r.rating} ★)
                  </strong>
                  <p style={{ fontSize: 13.5 }}>{r.comment}</p>
                  {r.hidden && <span className="badge inactive">Hidden</span>}
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button className="btn btn-outline btn-sm" onClick={() => toggleReviewHide(r._id)}>
                    {r.hidden ? 'Unhide' : 'Hide'}
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => deleteReview(r._id)}>
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'complaints' && (
        <div className="card">
          {complaints.length === 0 ? (
            <p>No complaints submitted yet.</p>
          ) : (
            complaints.map((c) => (
              <div
                key={c._id}
                style={{ padding: 14, borderBottom: '1px solid var(--border)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <strong style={{ color: 'var(--heading)' }}>
                    {c.subject} <small style={{ fontWeight: 400 }}>by {c.submittedBy?.fullName}</small>
                  </strong>
                  <span className={`badge ${c.status}`}>{c.status.replace('_', ' ')}</span>
                </div>
                <p style={{ fontSize: 13.5, marginBottom: 10 }}>{c.description}</p>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button className="btn btn-outline btn-sm" onClick={() => updateComplaint(c._id, 'under_review')}>
                    Under Review
                  </button>
                  <button className="btn btn-success btn-sm" onClick={() => updateComplaint(c._id, 'resolved')}>
                    Resolve
                  </button>
                  <button className="btn btn-danger btn-sm" onClick={() => updateComplaint(c._id, 'rejected')}>
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'assistant' && (
        <div className="chat-panel">
          <div className="chat-header">
            <div>
              <strong>🤖 Fixora Admin AI Assistant</strong>
              <div style={{ fontSize: 12, opacity: 0.8 }}>
                Live MongoDB insights • Optional Gemini API ready via <code>GEMINI_API_KEY</code>
              </div>
            </div>
            <span className="badge active">Online</span>
          </div>

          <div className="chat-messages">
            {messages.map((m, idx) => (
              <div key={idx} className={`chat-bubble ${m.role}`}>
                <FormattedText text={m.text} />
              </div>
            ))}
            {chatLoading && (
              <div className="chat-bubble assistant">Thinking using live platform data...</div>
            )}
            <div ref={chatEndRef} />
          </div>

          <div className="chat-suggestions">
            {QUICK_PROMPTS.map((q) => (
              <button key={q} className="chip" onClick={() => sendChat(q)}>
                {q}
              </button>
            ))}
          </div>

          <form
            className="chat-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              sendChat();
            }}
          >
            <input
              className="input"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask about pending verifications, bookings, complaints, revenue..."
            />
            <button type="submit" className="btn" disabled={chatLoading}>
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
