import React, { useState, useEffect, useCallback } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import AiChatWidget from './AiChatWidget';

const PAGE_TITLES = {
  '/': 'Fixora Home',
  '/services': 'Browse Services & Providers',
  '/customer': 'Customer Portal',
  '/provider': 'Service Provider Portal',
  '/admin': 'Admin Portal',
};

export default function Layout({ children }) {
  const { user, logout, health, checkHealth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const loadNotifications = useCallback(async () => {
    if (!user || !health.dbConnected) return;
    try {
      const data = await api.get('/notifications');
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // silent
    }
  }, [user, health.dbConnected]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications, location.pathname]);

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all', {});
      loadNotifications();
    } catch {
      // silent
    }
  };

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`, {});
      loadNotifications();
    } catch {
      // silent
    }
  };

  const closeSidebar = () => setSidebarOpen(false);

  const title = PAGE_TITLES[location.pathname] || 'Fixora Platform';

  const initials = (user?.fullName || 'G')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`}
        onClick={closeSidebar}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <NavLink to="/" className="sidebar-brand" onClick={closeSidebar}>
          <div className="brand-mark">F</div>
          <div>
            <div className="brand-text">
              Fix<span>ora</span>
            </div>
            <span className="brand-sub">Home Services Platform</span>
          </div>
        </NavLink>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">Explore</div>
          <NavLink to="/" end className="nav-link" onClick={closeSidebar}>
            <span className="nav-icon">🏠</span>
            <span>Home</span>
          </NavLink>
          <NavLink to="/services" className="nav-link" onClick={closeSidebar}>
            <span className="nav-icon">🛠️</span>
            <span>Services &amp; Providers</span>
          </NavLink>

          <div className="sidebar-section-label">Portals</div>
          <NavLink to="/customer" className="nav-link" onClick={closeSidebar}>
            <span className="nav-icon">👤</span>
            <span>Customer Portal</span>
            <span className="nav-badge">Book</span>
          </NavLink>
          <NavLink to="/provider" className="nav-link" onClick={closeSidebar}>
            <span className="nav-icon">🔧</span>
            <span>Provider Portal</span>
            <span className="nav-badge provider">Work</span>
          </NavLink>
          <NavLink to="/admin" className="nav-link" onClick={closeSidebar}>
            <span className="nav-icon">🛡️</span>
            <span>Admin Portal</span>
            <span className="nav-badge admin">Admin</span>
          </NavLink>

          {user?.role === 'admin' && (
            <>
              <div className="sidebar-section-label">Admin Tools</div>
              <NavLink
                to="/admin?tab=assistant"
                className="nav-link"
                onClick={closeSidebar}
              >
                <span className="nav-icon">🤖</span>
                <span>Admin AI Chatbot</span>
              </NavLink>
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          {user ? (
            <div className="user-mini-card">
              <div className="avatar">{initials}</div>
              <div className="user-mini-info">
                <div className="user-mini-name">{user.fullName}</div>
                <div className="user-mini-role">{user.role}</div>
              </div>
              <button
                className="btn btn-outline btn-sm"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                title="Log out"
              >
                Exit
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                className="btn btn-sm"
                onClick={() => {
                  closeSidebar();
                  navigate('/customer');
                }}
              >
                Sign In / Register
              </button>
            </div>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu-btn"
              onClick={() => setSidebarOpen((s) => !s)}
              aria-label="Toggle menu"
            >
              ☰
            </button>
            <div className="history-nav" aria-label="Page navigation">
              <button
                className="hist-btn"
                onClick={() => navigate(-1)}
                title="Go Back"
                aria-label="Go Back"
              >
                ←
              </button>
              <button
                className="hist-btn"
                onClick={() => navigate(1)}
                title="Go Forward"
                aria-label="Go Forward"
              >
                →
              </button>
            </div>
            <div className="topbar-title">{title}</div>
          </div>

          <div className="topbar-right">
            <button
              className="status-pill"
              onClick={checkHealth}
              title="Click to re-check API & MongoDB connection"
            >
              <span className={`status-dot ${health.dbConnected ? 'online' : ''}`} />
              <span>
                {health.dbConnected
                  ? 'MongoDB Connected'
                  : health.apiOnline
                    ? 'API Online • DB Pending'
                    : 'Server Offline'}
              </span>
            </button>

            {user && (
              <div style={{ position: 'relative' }}>
                <button
                  className="icon-btn"
                  onClick={() => setBellOpen((o) => !o)}
                  aria-label="Notifications"
                >
                  🔔
                  {unreadCount > 0 && <span className="bell-count">{unreadCount}</span>}
                </button>
                {bellOpen && (
                  <div className="notif-dropdown">
                    <div className="notif-header">
                      <strong style={{ color: 'var(--heading)', fontSize: 13 }}>
                        Notifications
                      </strong>
                      {unreadCount > 0 && (
                        <button
                          className="btn-sm"
                          style={{ color: 'var(--primary-dark)', fontWeight: 600 }}
                          onClick={markAllRead}
                        >
                          Mark all read
                        </button>
                      )}
                    </div>
                    {notifications.length === 0 ? (
                      <p style={{ fontSize: 13, padding: 12, textAlign: 'center' }}>
                        No notifications yet.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n._id}
                          className={`notif-item ${!n.read ? 'unread' : ''}`}
                          onClick={() => markRead(n._id)}
                        >
                          <div style={{ fontWeight: 600, color: 'var(--heading)' }}>
                            {n.title}
                          </div>
                          <div>{n.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="page-content">{children}</main>

        <footer className="footer">
          <div>© {new Date().getFullYear()} Fixora — Trusted Home Services Platform</div>
          <div>Built with React, Node.js, Express, MongoDB &amp; JWT</div>
        </footer>
      </div>
      <AiChatWidget />
    </div>
  );
}
