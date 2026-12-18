
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const API_URL = 'http://localhost:8000';

const Home = () => {
  const [properties, setProperties] = useState([]);
  const [searchAddress, setSearchAddress] = useState('');
  const [adTypeFilter, setAdTypeFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Mengambil data properti dari backend
  useEffect(() => {
    const fetchProperties = async () => {
      try {
        setLoading(true);
        setError('');

        const res = await axios.get(
          `${API_URL}/api/user/getallproperties`
        );

        if (res.data.success) {
          setProperties(res.data.data || []);
        }
      } catch (err) {
        setError(
          'Property data could not be loaded. Please try again.'
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProperties();
  }, []);

  // Filter properti
  const filteredProperties = properties.filter((item) => {
    const matchAddress = (item.propertyAddress || '')
      .toLowerCase()
      .includes(searchAddress.toLowerCase());

    const matchAdType =
      adTypeFilter === 'All' ||
      item.propertyAdType === adTypeFilter;

    const matchType =
      typeFilter === 'All' ||
      item.propertyType === typeFilter;

    return matchAddress && matchAdType && matchType;
  });

  // Mengambil gambar properti
  const getImageUrl = (property) => {
    const image = Array.isArray(property.propertyImage)
      ? property.propertyImage[0]
      : property.propertyImage;

    if (!image) {
      return 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900';
    }

    if (/^https?:\/\//i.test(image)) {
      return image;
    }

    return `${API_URL.replace(/\/$/, '')}/${String(image).replace(/^\//, '')}`;
  };

  // Format harga
  const formatPrice = (amount) => {
    return Number(amount || 0).toLocaleString('id-ID');
  };

  // Terjemahan status properti
  const getPropertyStatus = (status) => {
    const statuses = {
      Available: 'Available (Tersedia)',
      Booked: 'Booked (Sudah Dipesan)',
      Unavailable: 'Unavailable (Tidak Tersedia)',
      Sold: 'Sold (Terjual)',
    };

    return statuses[status] || status || 'Unavailable';
  };

  return (
    <div className="home-page">

      {/* ================= NAVBAR ================= */}
      <nav className="home-navbar">
        <Link to="/" className="home-brand">
          <span className="brand-mark">P</span>
          <span>
            Prop<span>Ease</span>
          </span>
        </Link>

        <div className="home-nav-links">
          <a href="#home">Home</a>
          <a href="#property">Property</a>
          <a href="#about">About Us</a>
        </div>

        <div className="home-nav-actions">
          <div className="login-dropdown">
            <button className="nav-login" type="button">
              Login <span>⌄</span>
            </button>

            <div className="login-dropdown-menu">
              <Link to="/login/renter">
                <strong>Renter</strong>
                <small>
                  Login to search for and rent properties
                </small>
              </Link>

              <Link to="/login/owner">
                <strong>Owner</strong>
                <small>
                  Login to market and manage properties
                </small>
              </Link>

              <Link to="/login/admin">
                <strong>Admin</strong>
                <small>
                  Login to administrator page
                </small>
              </Link>
            </div>
          </div>

          <Link to="/register" className="nav-register">
            Register Now <span>↗</span>
          </Link>
        </div>
      </nav>

      {/* ================= HOME / HERO ================= */}
      <section className="hero-section" id="home">
        <div className="hero-content">
          <div className="hero-label">
            <span className="hero-label-dot"></span>
            FIND YOUR DREAM HOME
          </div>

          <h1>
            Find a Place
            <br />
            to Live That <em>Feels</em>
            <br />
            Like Home.
          </h1>

          <p>
            Find a property that suits your needs.
            The experience of searching for, renting, and managing a home
            is now easier with PropEase.
          </p>

          <div className="hero-actions">
            <a href="#property" className="hero-primary">
              Search Property<span>↗</span>
            </a>

            <Link to="/login/owner" className="hero-secondary">
              Login as Owner
            </Link>
          </div>

          <div className="hero-note">
            <span>⌂</span>
            A selection of homes and properties, all on one platform.
          </div>
        </div>

        <div className="hero-visual">
          <img
            src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200"
            alt="PropEase modern living"
          />

          <div className="hero-image-caption">
            <span>YOUR NEXT CHAPTER STARTS HERE</span>
            <strong>Find a place to call home.</strong>
          </div>
        </div>
      </section>

      {/* ================= BENEFIT ================= */}
      <section className="intro-strip" id="benefit">
        <div>
          <span className="intro-number">01</span>
          <div>
            <strong>Search Property</strong>
            <p>
              Explore housing options based on location and needs.
            </p>
          </div>
        </div>

        <div>
          <span className="intro-number">02</span>
          <div>
            <strong>Manage with Ease</strong>
            <p>
              Manage property information and booking requests.
            </p>
          </div>
        </div>

        <div>
          <span className="intro-number">03</span>
          <div>
            <strong>More Practical</strong>
            <p>
              Property search and management needs
              in a single platform.
            </p>
          </div>
        </div>
      </section>

      {/* =================  ABOUT US ================= */}
      <section className="about-section" id="about">
        <div className="about-heading">
          <span className="section-eyebrow">ABOUT PROPEASE</span>
          <h2>
            Getting to Know Better <em>PropEase</em>
          </h2>
          <p>
            A digital solution for an easier property search and
            management experience.
          </p>
        </div>

        <div className="about-main">
          <div className="about-image">
            <img
              src="/Logo_PropEase.png"
              alt="PropEase Logo"
            />

            <div className="about-image-caption">
              <span>PROPEASE</span>
              <strong>Find. Manage. Live.</strong>
            </div>
          </div>

          <div className="about-description">
            <span className="about-label">WHO WE ARE</span>

            <h3>
              One Platform for Finding
              and Managing Properties.
            </h3>

            <p>
              PropEase is a digital platform designed
              to simplify the process of searching for, renting,
              and managing properties—all within a single system.
            </p>

            <p>
              We provide a more practical experience
              for both property seekers and property owners by presenting
              information that is structured, easily accessible,
              and transparent.
            </p>

            <p>
              Through PropEase, users can find
              property options that suit their needs, while
              property owners can manage information and
              booking requests in a more organized manner.
            </p>

            <a href="#property" className="about-link">
              Explore Properties <span>↗</span>
            </a>
          </div>
        </div>

        {/* VISI DAN MISI */}
        <div className="about-vision-mission">
          <div className="vision-card">
            <div className="about-card-icon">◎</div>
            <span className="about-label">OUR VISION</span>
            <h3>Our Vision</h3>
            <p>
              To become a trusted and innovative digital
              property platform that connects home seekers
              with property owners through an easy, secure,
              and efficient experience.
            </p>
          </div>

          <div className="mission-card">
            <div className="about-card-icon">✦</div>
            <span className="about-label">OUR MISSION</span>
            <h3>Our Mission</h3>

            <ul>
              <li>
                Providing property information that is structured
                and easily accessible.
              </li>
              <li>
                Making it easier for users to find a home
                that suits their needs and preferences.
              </li>
              <li>
                Helping owners market and manage
                their properties with ease.
              </li>
              <li>
                Supporting a more transparent
                and organized booking experience.
              </li>
            </ul>
          </div>
        </div>

        {/* SERVICES */}
        <div className="about-services">
          <div className="services-heading">
            <span className="section-eyebrow">WHAT WE OFFER</span>
            <h3>Services in One Platform</h3>
            <p>
              A range of conveniences to meet your needs
              for searching and managing properties.
            </p>
          </div>

          <div className="services-grid">
            <article className="service-card">
              <div className="service-icon">⌕</div>
              <h4>Property Search</h4>
              <p>
                Find a selection of properties based on address,
                property type, and your needs.
              </p>
            </article>

            <article className="service-card">
              <div className="service-icon">⌂</div>
              <h4>Property Management</h4>
              <p>
                Helps owners manage property information, pricing,
                photos, and availability status.
              </p>
            </article>

            <article className="service-card">
              <div className="service-icon">✓</div>
              <h4>Booking Request</h4>
              <p>
                Make it easier for prospective tenants
                to submit property booking requests.
              </p>
            </article>

            <article className="service-card">
              <div className="service-icon">◈</div>
              <h4>User Management</h4>
              <p>
                Supports account management as well as property owner
                approvals via an administrator.
              </p>
            </article>
          </div>
        </div>

        {/* CLOSING: ABOUT US */}
        <div className="about-bottom">
          <h3>
            Experience Ease at Every
            Step with PropEase.
          </h3>
          <p>
            Begin your journey to find a home
            or manage your property more conveniently.
          </p>

          <div>
            <Link to="/register" className="about-bottom-primary">
              Join Now ↗
            </Link>
            <Link to="/login/renter" className="about-bottom-secondary">
              Find a Home
            </Link>
          </div>
        </div>
      </section>

      {/* ================= PROPERTY ================= */}
      <section className="property-section" id="property">
        <div className="section-heading">
          <div>
            <span className="section-eyebrow">
              PROPERTY COLLECTION
            </span>

            <h2>Discover Selected Properties</h2>

            <p>
              Explore the various properties available
              and find the option that suits your needs.
            </p>
          </div>

          <div className="property-count">
            <strong>{filteredProperties.length}</strong>
            <span>Property found</span>
          </div>
        </div>

        {/* SEARCH AND FILTER */}
        <div className="property-filter">
          <div className="search-box">
            <span>⌕</span>
            <input
              type="text"
              placeholder="Search by property address..."
              value={searchAddress}
              onChange={(e) => setSearchAddress(e.target.value)}
            />
          </div>

          <select
            value={adTypeFilter}
            onChange={(e) => setAdTypeFilter(e.target.value)}
          >
            <option value="All">All Types of Ads</option>
            <option value="Rent">Rent</option>
            <option value="Sale">Sale</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="All">All Types of Ads</option>
            <option value="Residential">Residential</option>
            <option value="Commercial">Commercial</option>
          </select>
        </div>

        {/* PROPERTY LIST */}
        {loading ? (
          <div className="property-message">
            <div className="loading-spinner"></div>
            <p>Loading property list...</p>
          </div>
        ) : error ? (
          <div className="property-message">
            <p>{error}</p>
          </div>
        ) : filteredProperties.length === 0 ? (
          <div className="property-message">
            <div className="empty-icon">⌂</div>
            <h3>Property not found</h3>
            <p>
              Try changing your search keywords or property filters.
            </p>

            <button
              onClick={() => {
                setSearchAddress('');
                setAdTypeFilter('All');
                setTypeFilter('All');
              }}
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="property-grid">
            {filteredProperties.map((property) => (
              <article className="property-card" key={property._id}>
                <div className="property-image">
                  <img
                    src={getImageUrl(property)}
                    alt={property.propertyAddress || 'Property'}
                    onError={(e) => {
                      e.currentTarget.src =
                        'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900';
                    }}
                  />

                  <span
                    className={`property-status ${
                      property.isAvailable === 'Available'
                        ? 'available'
                        : 'unavailable'
                    }`}
                  >
                    {getPropertyStatus(property.isAvailable)}
                  </span>
                </div>

                <div className="property-card-body">
                  <div className="property-category">
                    <span>{property.propertyType}</span>
                    <span>•</span>
                    <span>
                      {property.propertyAdType === 'Rent'
                        ? 'Rent'
                        : property.propertyAdType === 'Sale'
                          ? 'Sale'
                          : property.propertyAdType}
                    </span>
                  </div>

                  <h3>{property.propertyAddress}</h3>

                  <div className="property-card-footer">
                    <div>
                      <span className="price-label">
                        {property.propertyAdType === 'Rent'
                          ? 'Rental price'
                          : 'Property price'}
                      </span>

                      <strong>
                        Rp {formatPrice(property.propertyAmt)}
                        {property.propertyAdType === 'Rent' && (
                          <small> / periode</small>
                        )}
                      </strong>
                    </div>

                    <Link
                      to="/login/renter"
                      className="property-detail-button"
                      title="Login to continue"
                    >
                      ↗
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ================= CTA ================= */}
      <section className="home-cta">
        <div>
          <span>START YOUR JOURNEY</span>

          <h2>
            Discover new opportunities
            <br />
            with PropEase.
          </h2>

          <p>
            Join us and enjoy the convenience of finding and
            managing properties all on a single platform.
          </p>
        </div>

        <div className="cta-actions">
          <Link to="/register">
            Create an account <span>↗</span>
          </Link>

          <Link to="/login/owner">
            Login as Owner
          </Link>
        </div>
      </section>

      {/* ================= FOOTER ================= */}
      <footer className="home-footer">
        <div className="footer-main">
          <Link to="/" className="home-brand footer-brand">
            <span className="brand-mark">P</span>
            <span>
              Prop<span>Ease</span>
            </span>
          </Link>

          <p>
            Simplifying the way you find and manage properties.
          </p>
        </div>

        <div className="footer-links">
          <a href="#home">Home</a>
          <a href="#property">Property</a>
          <a href="#about">About Us</a>
          <Link to="/login/renter">Login</Link>
        </div>

        <span className="footer-copyright">
          © 2026 PropEase. All rights reserved.
        </span>
      </footer>

    </div>
  );
};

export default Home;