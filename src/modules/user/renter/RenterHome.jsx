import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_URL = 'http://localhost:8000';

const initialBookingForm = {
  nik: '',
  fullName: '',
  email: '',
  birthPlace: '',
  birthDate: '',
  domicileAddress: '',
  maritalStatus: '',
  phone: '',
  occupation: '',
  bookingPurpose: '',
  notes: '',
};

const RenterHome = () => {
  const navigate = useNavigate();

  // USER
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const token = localStorage.getItem('token');

  // MAIN STATE
  const [properties, setProperties] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tab, setTab] = useState('properties');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // PROPERTY DETAIL
  const [selectedProperty, setSelectedProperty] = useState(null);

  // BOOKING FORM
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingForm, setBookingForm] = useState({
    ...initialBookingForm,
    fullName: user?.name || '',
    email: user?.email || '',
  });

  const [bookingPropertyId, setBookingPropertyId] = useState('');

  // AUTH HEADERS
  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('token')}`,
  });

  // FETCH DATA
  const fetchData = async () => {
    setLoading(true);
    setError('');

    try {
      const propRes = await axios.get(
        `${API_URL}/api/user/getallproperties`
      );

      setProperties(propRes.data.data || []);

      if (!localStorage.getItem('token')) {
        setBookings([]);
        setError('Login session not found. Please log in again.');
        return;
      }

      const bookRes = await axios.get(
        `${API_URL}/api/user/getallbookings`,
        {
          headers: getHeaders(),
        }
      );

      setBookings(bookRes.data.data || []);

    } catch (err) {
      console.error('Fetch Data Error:', err);

      if (err.response?.status === 401) {
        setError('Your login session has expired. Please log in again.');
      } else {
        setError(
          err.response?.data?.message ||
          'Failed to retrieve data. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate('/login/renter', { replace: true });
      return;
    }

    fetchData();
  }, []);

  // LOGOUT
   const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  // PROPERTY STATUS
  const normalizePropertyStatus = (status) => {
    const value = String(status || '').toLowerCase();

    if (value === 'sold') return 'Sold';

    if (value === 'booked' || value === 'unavailable') {
      return 'Booked';
    }

    if (value === 'available') return 'Available';

    return 'Unknown';
  };

  const getPropertyStatusClass = (status) => {
    const value = normalizePropertyStatus(status);

    if (value === 'Available') return 'available';

    return 'unavailable';
  };

  // BOOKING STATUS
  const getStatusClass = (status) => {
    const value = String(status || '').toLowerCase();

    if (value === 'booked' || value === 'approved') {
      return 'status-approved';
    }

    if (value === 'pending') {
      return 'status-pending';
    }

    if (
      value === 'rejected' ||
      value === 'cancelled' ||
      value === 'canceled'
    ) {
      return 'status-rejected';
    }

    return 'status-neutral';
  };

  const formatBookingStatus = (status) => {
    const value = String(status || '').toLowerCase();

    if (value === 'booked' || value === 'approved') {
      return 'Approved';
    }

    if (value === 'pending') return 'Pending';

    if (value === 'rejected') return 'Rejected';

    if (value === 'cancelled' || value === 'canceled') {
      return 'Cancelled';
    }

    return status || 'Unknown';
  };

  // PROPERTY IMAGE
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

    return `${API_URL}/${String(image).replace(/^\/+/, '')}`;
  };

  // FORMAT PRICE
   const formatPrice = (price) => {
    return Number(price || 0).toLocaleString('id-ID');
  };

  const getPricePeriod = (period) => {
    const periods = {
      Daily: '/ day',
      Monthly: '/ month',
      Yearly: '/ year',
    };

    return periods[period] || '/ month';
  };

  const getPropertyPrice = (property) => {
    const price = `Rp ${formatPrice(property.propertyAmt)}`;

    if (property.propertyAdType === 'Rent') {
      return `${price} ${getPricePeriod(property.pricePeriod)}`;
    }

    return price;
  };

  // PROPERTY DETAIL
 const openPropertyDetail = (property) => {
    setSelectedProperty(property);
  };

  const closePropertyDetail = () => {
    setSelectedProperty(null);
  };

  // OPEN BOOKING FORM
  const handleBook = (property) => {
    if (normalizePropertyStatus(property.isAvailable) !== 'Available') {
      alert('Sorry, this property is no longer available.');
      return;
    }

    if (!token) {
      alert('Please log in first.');
      navigate('/login/renter');
      return;
    }

    setBookingForm({
      ...initialBookingForm,
      fullName: user?.name || '',
      email: user?.email || '',
    });

    setSelectedProperty(property);
    setShowBookingModal(true);
  };

  // CLOSE BOOKING FORM
 const closeBookingModal = () => {
    if (bookingPropertyId) return;

    setShowBookingModal(false);
    setSelectedProperty(null);
  };

  // UPDATE BOOKING FORM
 const handleBookingFormChange = (e) => {
    const { name, value } = e.target;

    setBookingForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // SUBMIT BOOKING
  const submitBooking = async (e) => {
    e.preventDefault();

    if (bookingPropertyId || !selectedProperty) return;

    if (!localStorage.getItem('token')) {
      alert('Login session not found. Please log in again.');
      navigate('/login/renter');
      return;
    }

    const requiredFields = [
      'nik',
      'fullName',
      'email',
      'birthPlace',
      'birthDate',
      'domicileAddress',
      'maritalStatus',
      'phone',
      'occupation',
      'bookingPurpose',
    ];

    const isIncomplete = requiredFields.some(
      (field) => !String(bookingForm[field] || '').trim()
    );

    if (isIncomplete) {
      alert('Please complete all required fields.');
      return;
    }

    if (!/^\d{16}$/.test(bookingForm.nik)) {
      alert('The NIK must consist of 16 digits.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(bookingForm.email)) {
      alert('Invalid email format.');
      return;
    }

    const normalizedPhone = bookingForm.phone.replace(/[\s-]/g, '');

    if (!/^\+?\d{9,15}$/.test(normalizedPhone)) {
      alert('Invalid phone number.');
      return;
    }

    if (
      normalizePropertyStatus(selectedProperty.isAvailable) !== 'Available'
    ) {
      alert('The property is no longer available.');
      return;
    }

    setBookingPropertyId(selectedProperty._id);

    try {
      const bookingPayload = {
        userName: bookingForm.fullName.trim(),
        phone: bookingForm.phone.trim(),
        bookingDetails: {
          nik: bookingForm.nik,
          email: bookingForm.email.trim(),
          birthPlace: bookingForm.birthPlace.trim(),
          birthDate: bookingForm.birthDate,
          domicileAddress: bookingForm.domicileAddress.trim(),
          maritalStatus: bookingForm.maritalStatus,
          occupation: bookingForm.occupation.trim(),
          bookingPurpose: bookingForm.bookingPurpose,
          notes: bookingForm.notes.trim(),
        },
      };

      const response = await axios.post(
        `${API_URL}/api/user/bookinghandle/${selectedProperty._id}`,
        bookingPayload,
        { headers: getHeaders() }
      );

      alert(
        response.data.message ||
        'The booking request has been successfully sent.'
      );

      setShowBookingModal(false);
      setSelectedProperty(null);

      setBookingForm({
        ...initialBookingForm,
        fullName: user?.name || '',
        email: user?.email || '',
      });

      await fetchData();
      setTab('history');

    } catch (err) {
      console.error('Submit Booking Error:', err);

      alert(
        err.response?.data?.message ||
        'Failed to submit booking. Please try again.'
      );
    } finally {
      setBookingPropertyId('');
    }
  };


  // STATISTICS
 const pendingBookings = bookings.filter(
    (booking) =>
      String(booking.bookingStatus || '').toLowerCase() === 'pending'
  ).length;

  const availableProperties = properties.filter(
    (property) =>
      normalizePropertyStatus(property.isAvailable) === 'Available'
  ).length;

  const approvedBookings = bookings.filter(
    (booking) =>
      ['booked', 'approved'].includes(
        String(booking.bookingStatus || '').toLowerCase()
      )
  ).length;

  // RENDER
  return (
    <div className="renter-dashboard">

      {/* SIDEBAR */}
      <aside className="renter-sidebar">
        <div className="renter-brand">
          <span className="renter-brand-icon">P</span>
          <span>PropEase</span>
        </div>
        <div className="sidebar-section-label">
          MENU UTAMA
        </div>
        <nav className="renter-nav">
          <button
            className={tab === 'properties' ? 'active' : ''}
            onClick={() => setTab('properties')}
          >
            <span className="nav-icon">⌂</span>
            <span>All Properties</span>
          </button>
          <button
            className={tab === 'history' ? 'active' : ''}
            onClick={() => setTab('history')}
          >
            <span className="nav-icon">▤</span>
            <span>Booking History</span>

            {pendingBookings > 0 && (
              <small>{pendingBookings}</small>
            )}
          </button>
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || 'R'}
            </div>
            <div className="sidebar-user-info">
              <strong>{user?.name || 'Renter'}</strong>
              <span>Renter Account</span>
            </div>
          </div>
          <button
            className="sidebar-logout"
            onClick={handleLogout}
          >
            <span>↪</span> Log Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="renter-main">

        {/* TOPBAR */}
        <header className="renter-topbar">
          <div>
            <span className="topbar-label">RENTER PORTAL</span>
            <h2>My Dashboard</h2>
          </div>
          <div className="topbar-profile">

            <div className="topbar-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || 'R'}
            </div>
            <div>
              <strong>{user?.name || 'Renter'}</strong>
              <span>Renter</span>
            </div>
          </div>
        </header>

        {/* WELCOME */}
        <section className="renter-welcome">
          <div>
            <span>WELCOME TO PROPEASE</span>
            <h1>
              Hello, {user?.name?.split(' ')[0] || 'Renter'}!
            </h1>
            <p>
              Find a property that suits your
              needs and plan your dream home.
            </p>
          </div>
          <div className="welcome-decoration">⌂</div>
        </section>

        {/* STATISTICS */}
        <section className="renter-stat-grid">
          <div className="renter-stat-card">
            <div className="stat-icon properties-icon">
              ⌂
            </div>
            <div>
              <span>Total Properti</span>
              <h3>{properties.length}</h3>
              <small>Properties listed on the platform</small>
            </div>
          </div>

          <div className="renter-stat-card">
            <div className="stat-icon booking-icon">
              ▤
            </div>
            <div>
              <span>Total Booking</span>
              <h3>{bookings.length}</h3>
              <small>Your booking request</small>
            </div>
          </div>

          <div className="renter-stat-card">
            <div className="stat-icon pending-icon">
              ◷
            </div>
            <div>
              <span>Awaiting Confirmation</span>
              <h3>{pendingBookings}</h3>
              <small>
                {approvedBookings} booking has been approved
              </small>
            </div>
          </div>
        </section>

        {/* MAIN CONTENT AREA */}
        <section className="renter-content">
          <div className="renter-content-header">
            <div>
              <span className="content-eyebrow">
                PROPERTY MANAGEMENT
              </span>
              <h2>
                {tab === 'properties'
                  ? 'Explore Properties'
                  : 'My Bookings'}
              </h2>
              <p>
                {tab === 'properties'
                  ? 'Explore the selection of properties available to you.'
                  : 'Monitor all your property booking requests.'}
              </p>
            </div>
            <div className="renter-tab-switch">
              <button
                className={tab === 'properties' ? 'active' : ''}
                onClick={() => setTab('properties')}
              >
                All Properties
              </button>
              <button
                className={tab === 'history' ? 'active' : ''}
                onClick={() => setTab('history')}
              >
                My Bookings
              </button>
            </div>
          </div>

          {/* ERROR MESSAGE */}
          {error && (
            <div className="renter-alert">
              <span>{error}</span>
              <button onClick={fetchData}>
                Try Again
              </button>
            </div>
          )}

          {/* LOADING */}
          {loading ? (
            <div className="renter-empty">
              <div className="renter-loader"></div>
              <p>Memuat data...</p>
            </div>
          ) : tab === 'properties' ? (

            /* PROPERTY LIST */
            properties.length > 0 ? (
              <div className="renter-property-grid">
                {properties.map((property) => {
                  const propertyStatus =
                    normalizePropertyStatus(property.isAvailable);
                  const isAvailable =
                    propertyStatus === 'Available';
                  return (
                    <article
                      className="renter-property-card"
                      key={property._id}
                      onClick={() => openPropertyDetail(property)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (
                          e.key === 'Enter' ||
                          e.key === ' '
                        ) {
                          e.preventDefault();
                          openPropertyDetail(property);
                        }
                      }}
                    >

                      {/* PROPERTY IMAGE */}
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
                            getPropertyStatusClass(property.isAvailable)
                          }`}
                        >
                          {propertyStatus}
                        </span>
                      </div>

                      {/* PROPERTY INFORMATION */}
                      <div className="property-card-body">
                        <div className="property-category">
                          <span>{property.propertyType}</span>
                          <span>•</span>
                          <span>
                            {property.propertyAdType === 'Rent'
                              ? 'For Rent'
                              : property.propertyAdType === 'Sale'
                                ? 'For Sale'
                                : property.propertyAdType}
                          </span>
                        </div>
                        <h3>{property.propertyAddress}</h3>
                        <div className="property-price">
                          <strong>
                            Rp {formatPrice(property.propertyAmt)}
                          </strong>
                          {property.propertyAdType === 'Rent' && (
                            <span>
                              {getPricePeriod(property.pricePeriod)}
                            </span>
                          )}
                        </div>
                        {property.additionalInfo && (
                          <p className="property-description">
                            {property.additionalInfo.length > 100
                              ? `${property.additionalInfo.substring(0, 100)}...`
                              : property.additionalInfo}
                          </p>
                        )}
                        <div className="property-owner-info">
                          <span>Contact Owner</span>
                          <strong>
                            {property.ownerContact || '-'}
                          </strong>
                        </div>
                        <button
                          className="property-book-button"
                          disabled={
                            !isAvailable ||
                            bookingPropertyId !== ''
                          }
                          onClick={(e) => {
                            e.stopPropagation();
                            handleBook(property);
                          }}
                        >
                          {isAvailable
                            ? 'Get Info / Book →'
                            : propertyStatus === 'Sold'
                              ? 'Property Sold'
                              : propertyStatus === 'Booked'
                                ? 'Already Booked'
                                : 'Not Available'}
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="renter-empty">
                <span>⌂</span>
                <h3>No Properties Yet</h3>
                <p>
                  There are no properties listed at the moment.
                </p>
              </div>
            )
          ) : (

            /* BOOKING HISTORY */
            bookings.length > 0 ? (
              <div className="booking-history-list">
                {bookings.map((booking) => {
                  const property =
                    booking.propertId &&
                    typeof booking.propertId === 'object'
                      ? booking.propertId
                      : null;
                  return (
                    <article
                      className="booking-history-card"
                      key={booking._id}
                    >
                      <div className="booking-history-image">
                        {property ? (
                          <img
                            src={getImageUrl(property)}
                            alt={property.propertyAddress}
                            onError={(e) => {
                              e.currentTarget.src =
                                'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900';
                            }}
                          />
                        ) : (
                          <div className="booking-image-placeholder">
                            ⌂
                          </div>
                        )}
                      </div>
                      <div className="booking-history-info">
                        <span className="booking-history-category">
                          {property?.propertyType || 'Property'}
                          {' • '}
                          {property?.propertyAdType === 'Rent'
                            ? 'For Rent'
                            : property?.propertyAdType === 'Sale'
                              ? 'For Sale'
                              : 'Booking'}
                        </span>
                        <h3>
                          {property?.propertyAddress ||
                            'Property information is not available'}
                        </h3>
                        <p className="booking-history-price">
                          {property
                            ? getPropertyPrice(property)
                            : 'Price not available'}
                        </p>
                        <span className="booking-date">
                          Date of submission:{' '}
                          {booking.createdAt
                            ? new Date(booking.createdAt).toLocaleDateString(
                                'id-ID',
                                {
                                  day: '2-digit',
                                  month: 'long',
                                  year: 'numeric',
                                }
                              )
                            : '-'}
                        </span>
                      </div>
                      <div className="booking-history-status">
                        <span
                          className={`booking-status ${getStatusClass(
                            booking.bookingStatus
                          )}`}
                        >
                          {formatBookingStatus(booking.bookingStatus)}
                        </span>
                        <small>
                          Booking ID: {String(booking._id).slice(-8)}
                        </small>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="renter-empty">
                <span>▤</span>
                <h3>No Booking History Yet</h3>
                <p>
                  Your property booking request will appear here.
                </p>
                <button
                  className="empty-action"
                  onClick={() => setTab('properties')}
                >
                  Explore Properties →
                </button>
              </div>
            ))}
        </section>

        {/* FOOTER */}
        <footer className="renter-footer">
          © 2026 PropEase. All rights reserved.
        </footer>
      </main>

      {/* PROPERTY DETAIL MODAL */}
      {selectedProperty && !showBookingModal && (
        <div
          className="renter-modal-overlay"
          onClick={closePropertyDetail}
        >
          <div
            className="renter-modal property-detail-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="renter-modal-close"
              onClick={closePropertyDetail}
              aria-label="Tutup detail properti"
            >
              ×
            </button>
            <img
              className="detail-property-image"
              src={getImageUrl(selectedProperty)}
              alt={selectedProperty.propertyAddress}
              onError={(e) => {
                e.currentTarget.src =
                  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=900';
              }}
            />
            <div className="renter-modal-content">
              <span className="detail-eyebrow">
                {selectedProperty.propertyType}
                {' • '}
                {selectedProperty.propertyAdType === 'Rent'
                  ? 'FOR RENT'
                  : 'FOR SALE'}
              </span>
              <h2>{selectedProperty.propertyAddress}</h2>
              <h3 className="detail-price">
                {getPropertyPrice(selectedProperty)}
              </h3>
              <div className="detail-information-grid">
                <div>
                  <span>Property Status</span>
                  <strong>
                    {normalizePropertyStatus(
                      selectedProperty.isAvailable
                    )}
                  </strong>
                </div>
                <div>
                  <span>Property Type</span>
                  <strong>{selectedProperty.propertyType}</strong>
                </div>
                <div>
                  <span>Offer Type</span>
                  <strong>
                    {selectedProperty.propertyAdType === 'Rent'
                      ? 'For Rent'
                      : 'For Sale'}
                  </strong>
                </div>
                <div>
                  <span>Owner Name</span>
                  <strong>
                    {selectedProperty.ownerName ||
                      selectedProperty.ownerId?.name ||
                      '-'}
                  </strong>
                </div>
                <div>
                  <span>Contact Owner</span>
                  <strong>
                    {selectedProperty.ownerContact || '-'}
                  </strong>
                </div>
              </div>
              <div className="detail-description">
                <h4>Property Description</h4>
                <p>
                  {selectedProperty.additionalInfo ||
                    'There is no additional information regarding this property.'}
                </p>
              </div>
              <button
                className="property-book-button"
                disabled={
                  normalizePropertyStatus(
                    selectedProperty.isAvailable
                  ) !== 'Available'
                }
                onClick={() => handleBook(selectedProperty)}
              >
                {normalizePropertyStatus(
                  selectedProperty.isAvailable
                ) === 'Available'
                  ? 'Get Info / Book →'
                  : 'Property Not Available'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* BOOKING FORM MODAL */}
      {showBookingModal && selectedProperty && (
        <div
          className="renter-modal-overlay"
          onClick={closeBookingModal}
        >
          <div
            className="renter-modal booking-form-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="renter-modal-close"
              onClick={closeBookingModal}
              disabled={bookingPropertyId !== ''}
              aria-label="Close booking form"
            >
              ×
            </button>
            <div className="renter-modal-content">
              <span className="detail-eyebrow">
                BOOKING APPLICATION
              </span>
              <h2>Booking Request Form</h2>
              <p className="booking-form-description">
                Provide your personal details to request a property booking.
              </p>
              <div className="booking-selected-property">
                <strong>
                  {selectedProperty.propertyAddress}
                </strong>
                <span>
                  {getPropertyPrice(selectedProperty)}
                </span>
              </div>
              <form onSubmit={submitBooking}>
                <div className="booking-form-grid">
                  <div className="booking-field">
                    <label htmlFor="booking-nik">NIK *</label>
                    <input
                      id="booking-nik"
                      name="nik"
                      type="text"
                      maxLength={16}
                      inputMode="numeric"
                      value={bookingForm.nik}
                      onChange={(e) => {
                        setBookingForm((prev) => ({
                          ...prev,
                          nik: e.target.value.replace(/\D/g, ''),
                        }));
                      }}
                      placeholder="Enter your 16-digit NIK"
                      required
                    />
                  </div>
                  <div className="booking-field">
                    <label htmlFor="booking-name">
                     Full Name *
                    </label>
                    <input
                      id="booking-name"
                      name="fullName"
                      type="text"
                      value={bookingForm.fullName}
                      onChange={handleBookingFormChange}
                      placeholder="Name as it appears on identification"
                      required
                    />
                  </div>
                  <div className="booking-field">
                    <label htmlFor="booking-email">
                      Active Email *
                    </label>
                    <input
                      id="booking-email"
                      name="email"
                      type="email"
                      value={bookingForm.email}
                      onChange={handleBookingFormChange}
                      placeholder="nama@email.com"
                      required
                    />
                  </div>
                  <div className="booking-field">
                    <label htmlFor="booking-phone">
                      Active Phone Number *
                    </label>
                    <input
                      id="booking-phone"
                      name="phone"
                      type="tel"
                      value={bookingForm.phone}
                      onChange={handleBookingFormChange}
                      placeholder="08xxxxxxxxxx"
                      required
                    />
                  </div>
                  <div className="booking-field">
                    <label htmlFor="booking-birth-place">
                      Place of birth *
                    </label>
                    <input
                      id="booking-birth-place"
                      name="birthPlace"
                      type="text"
                      value={bookingForm.birthPlace}
                      onChange={handleBookingFormChange}
                      placeholder="City of birth"
                      required
                    />
                  </div>
                  <div className="booking-field">
                    <label htmlFor="booking-birth-date">
                      Date of birth *
                    </label>
                    <input
                      id="booking-birth-date"
                      name="birthDate"
                      type="date"
                      value={bookingForm.birthDate}
                      max={new Date().toISOString().split('T')[0]}
                      onChange={handleBookingFormChange}
                      required
                    />
                  </div>
                  <div className="booking-field">
                    <label htmlFor="booking-marital">
                      Marital Status *
                    </label>
                    <select
                      id="booking-marital"
                      name="maritalStatus"
                      value={bookingForm.maritalStatus}
                      onChange={handleBookingFormChange}
                      required
                    >
                      <option value="">Select status</option>
                      <option value="Not married yet">
                        Not married yet
                      </option>
                      <option value="Married">
                        Married
                      </option>
                      <option value="Others">
                        Others
                      </option>
                    </select>
                  </div>
                  <div className="booking-field">
                    <label htmlFor="booking-occupation">
                      Job *
                    </label>
                    <input
                      id="booking-occupation"
                      name="occupation"
                      type="text"
                      value={bookingForm.occupation}
                      onChange={handleBookingFormChange}
                      placeholder="Current job"
                      required
                    />
                  </div>
                  <div className="booking-field full-width">
                    <label htmlFor="booking-address">
                      Current Residential Address *
                    </label>
                    <textarea
                      id="booking-address"
                      name="domicileAddress"
                      rows="3"
                      value={bookingForm.domicileAddress}
                      onChange={handleBookingFormChange}
                      placeholder="Enter your full residential address"
                      required
                    />
                  </div>
                  <div className="booking-field full-width">
                    <label htmlFor="booking-purpose">
                      Booking Purpose *
                    </label>
                    <select
                      id="booking-purpose"
                      name="bookingPurpose"
                      value={bookingForm.bookingPurpose}
                      onChange={handleBookingFormChange}
                      required
                    >
                      <option value="">Select booking destination</option>
                      <option value="Residence">
                       Residence
                      </option>
                      <option value="Investment">
                        Investment
                      </option>
                      <option value="Place of Business">
                        Place of Business
                      </option>
                      <option value="Others">
                        Others
                      </option>
                    </select>
                  </div>
                  <div className="booking-field full-width">
                    <label htmlFor="booking-notes">
                      Additional Notes (Optional)
                    </label>
                    <textarea
                      id="booking-notes"
                      name="notes"
                      rows="3"
                      value={bookingForm.notes}
                      onChange={handleBookingFormChange}
                      placeholder="Additional information, if needed"
                    />
                  </div>
                </div>
                <p className="booking-privacy-note">
                  The personal data you provide is used
                  for the purpose of submitting a booking. Identity information
                  is not displayed publicly and must be
                  protected by the management.
                </p>
                <div className="booking-form-actions">
                  <button
                    type="button"
                    className="booking-cancel-button"
                    onClick={closeBookingModal}
                    disabled={bookingPropertyId !== ''}
                  >
                    Cancelled
                  </button>
                  <button
                    type="submit"
                    className="property-book-button"
                    disabled={bookingPropertyId !== ''}
                  >
                    {bookingPropertyId
                      ? 'Submitting an Application...'
                      : 'Submit Booking Request'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RenterHome;