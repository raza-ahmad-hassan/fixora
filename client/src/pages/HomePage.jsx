import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const CATEGORIES = [
  {
    name: 'Plumbing',
    desc: 'Leak fixes, pipe repairs, faucet & bathroom fittings.',
    img: '/images/service-plumbing.jpg',
    price: 'Custom Quote',
  },
  {
    name: 'Electrical Work',
    desc: 'Wiring, breaker panels, switches & safety inspections.',
    img: '/images/service-electrical.jpg',
    price: 'Custom Quote',
  },
  {
    name: 'AC Repair',
    desc: 'Split AC servicing, gas refill, cleaning & installation.',
    img: '/images/service-ac-repair.jpg',
    price: 'Custom Quote',
  },
  {
    name: 'Painting',
    desc: 'Interior walls, exterior touch-ups & smooth finishes.',
    img: '/images/service-painting.jpg',
    price: 'Custom Quote',
  },
  {
    name: 'Cleaning',
    desc: 'Deep kitchen, bathroom, sofa & full home cleaning.',
    img: '/images/service-cleaning.jpg',
    price: 'Custom Quote',
  },
  {
    name: 'Carpentry',
    desc: 'Furniture assembly, door locks, cabinets & woodwork.',
    img: '/images/service-carpentry.jpg',
    price: 'Custom Quote',
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(`/services${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
  };

  return (
    <div>
      {/* HERO */}
      <section className="hero-banner">
        <div>
          <div className="hero-eyebrow">Verified Home Service Platform</div>
          <h1>
            Trusted Home Services, <span>All in One Place</span>
          </h1>
          <p>
            Find verified professionals for plumbing, electrical work, AC repair,
            painting, cleaning, and carpentry. Compare ratings and availability, agree on
            your own price directly with the provider, and book in seconds.
          </p>

          <form className="hero-search" onSubmit={handleSearch}>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search plumbing, AC repair, electrician, cleaning..."
            />
            <button type="submit" className="btn">
              Find Service
            </button>
          </form>

          <div className="hero-actions">
            <button className="btn" onClick={() => navigate('/services')}>
              Browse Services
            </button>
            <button className="btn btn-outline" onClick={() => navigate('/provider')}>
              Join as Provider
            </button>
          </div>
        </div>

        <div className="hero-image-wrap">
          <img
            src="/images/hero-home-services.jpg"
            alt="Fixora verified home service technicians"
          />
        </div>
      </section>

      {/* UNIFIED PORTALS */}
      <section style={{ marginBottom: 40 }}>
        <div className="section-head">
          <div>
            <h2>All Fixora Portals</h2>
            <p>Access Customer, Service Provider, and Admin portals directly from here or the sidebar.</p>
          </div>
        </div>
        <div className="grid-3">
          <div className="portal-card">
            <div className="portal-icon">👤</div>
            <h3>Customer Portal</h3>
            <p>
              Browse verified providers, check ratings and pricing, send booking requests,
              track job status, submit reviews, and manage complaints.
            </p>
            <button className="btn" onClick={() => navigate('/customer')}>
              Open Customer Portal →
            </button>
          </div>

          <div className="portal-card">
            <div className="portal-icon provider">🔧</div>
            <h3>Service Provider Portal</h3>
            <p>
              List your services in PKR, configure your weekly availability schedule,
              accept or reject bookings, and track customer reviews.
            </p>
            <button className="btn btn-success" onClick={() => navigate('/provider')}>
              Open Provider Portal →
            </button>
          </div>

          <div className="portal-card">
            <div className="portal-icon admin">🛡️</div>
            <h3>Admin Portal</h3>
            <p>
              Secure control panel to verify providers, manage service categories, oversee
              bookings, moderate reviews, and resolve disputes safely.
            </p>
            <button
              className="btn"
              style={{ background: 'var(--purple)' }}
              onClick={() => navigate('/admin')}
            >
              Open Admin Portal →
            </button>
          </div>
        </div>
      </section>

      {/* SERVICE CATEGORIES */}
      <section style={{ marginBottom: 40 }}>
        <div className="section-head">
          <div>
            <h2>Popular Home Services</h2>
            <p>Choose a category to explore available verified professionals.</p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => navigate('/services')}>
            View All Services →
          </button>
        </div>

        <div className="grid-3">
          {CATEGORIES.map((cat) => (
            <div
              key={cat.name}
              className="service-card"
              style={{ cursor: 'pointer' }}
              onClick={() => navigate(`/services?category=${encodeURIComponent(cat.name)}`)}
            >
              <img src={cat.img} alt={cat.name} className="service-card-img" />
              <div className="service-card-body">
                <h3>{cat.name}</h3>
                <p style={{ fontSize: 13.5 }}>{cat.desc}</p>
                <div className="service-meta">
                  <span className="price-tag">{cat.price}</span>
                  <span style={{ color: 'var(--primary-dark)', fontWeight: 600 }}>
                    Explore →
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="card">
        <div className="section-head" style={{ marginBottom: 16 }}>
          <div>
            <h2>How Fixora Works</h2>
            <p>Connected end-to-end across Customers, Providers, and Admin via MongoDB &amp; REST API.</p>
          </div>
        </div>
        <div className="grid-3">
          <div>
            <span className="badge" style={{ marginBottom: 8 }}>Step 1</span>
            <h3 style={{ color: 'var(--heading)', marginBottom: 6 }}>Register &amp; Browse</h3>
            <p style={{ fontSize: 13.5 }}>
              Customers create an account and search verified services by category, rating, and price.
            </p>
          </div>
          <div>
            <span className="badge accepted" style={{ marginBottom: 8 }}>Step 2</span>
            <h3 style={{ color: 'var(--heading)', marginBottom: 6 }}>Book &amp; Track Live</h3>
            <p style={{ fontSize: 13.5 }}>
              Choose a date and time slot. Providers receive instant notifications and accept or complete the job.
            </p>
          </div>
          <div>
            <span className="badge under_review" style={{ marginBottom: 8 }}>Step 3</span>
            <h3 style={{ color: 'var(--heading)', marginBottom: 6 }}>Review &amp; Verify</h3>
            <p style={{ fontSize: 13.5 }}>
              Customers rate completed jobs while Admin monitors platform quality with AI-assisted insights.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
