import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_URL = 'http://localhost:8000';
const initialForm = {
  propertyType: 'Residential',
  propertyAdType: 'Rent',
  propertyAddress: '',
  ownerContact: '',
  propertyAmt: '',
  pricePeriod: 'Monthly',
  additionalInfo: '',
};

const OwnerHome = () => {
  const navigate = useNavigate();

  const user = JSON.parse(localStorage.getItem('user') || 'null');
  const token = localStorage.getItem('token');

  const [tab, setTab] = useState('add');
  const [properties, setProperties] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [form, setForm] = useState(initialForm);
  const [images, setImages] = useState([]);

  const [editingProperty, setEditingProperty] = useState(null);
  const [editForm, setEditForm] = useState(initialForm);
  const [selectedProperty, setSelectedProperty] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingPropertyId, setUpdatingPropertyId] = useState('');
  const [processingBookingId, setProcessingBookingId] = useState('');

  const [error, setError] = useState('');

  // Header authorization
  const getHeaders = () => {
    const token = localStorage.getItem('token');

    return {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    };
  };

  // Retrieving property and booking data
  const fetchOwnerData = async () => {
    setLoading(true);
    setError('');

    try {
      const [propertyResponse, bookingResponse] = await Promise.all([
        axios.get(`${API_URL}/api/owner/getallproperties`, {
          headers: getHeaders(),
        }),

        axios.get(`${API_URL}/api/owner/getallbookings`, {
          headers: getHeaders(),
        }),
      ]);

      // Ambil data properti
      const propertyData = propertyResponse.data?.data || [];

      // Ambil data booking
      const bookingData = bookingResponse.data?.data || [];

      // Periksa struktur booking tanpa mencetak data pribadi
      console.log('Total bookings:', bookingData.length);

      console.log(
        'Booking details availability:',
        bookingData.map((booking) => ({
          bookingId: booking._id,
          hasBookingDetails: Boolean(booking.bookingDetails),
          detailFields: booking.bookingDetails
            ? Object.keys(booking.bookingDetails)
            : [],
        }))
      );

      setProperties(propertyData);
      setBookings(bookingData);

    } catch (err) {
      console.error('Fetch Owner Data Error:', err);

      setError(
        err.response?.data?.message ||
        'Failed to retrieve dashboard data.'
      );

      setProperties([]);
      setBookings([]);

    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOwnerData();
  }, []);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  // Format harga
  const formatPrice = (price, adType, period) => {
    const formatted = new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(Number(price) || 0);

    if (adType === 'Rent') {
      const periodLabel = {
        Daily: 'day',
        Monthly: 'month',
        Yearly: 'year',
      };
      return `${formatted} / ${periodLabel[period] || 'month'}`;
    }
    return formatted;
  };

  // Getting the image URL
  const getPropertyImage = (property) => {
    const image = Array.isArray(property.propertyImage)
      ? property.propertyImage[0]
      : property.propertyImage;

    if (!image) {
      return 'https://placehold.co/800x500/eaf1eb/315f50?text=No+Property+Image';
    }
    if (image.startsWith('http')) {
      return image;
    }
    return `${API_URL}/${image.replace(/^\/+/, '')}`;
  };

  // Converting the old status to the status used by the frontend
  const normalizePropertyStatus = (status) => {
    const value = String(status || '').toLowerCase();

    if (value === 'sold') return 'Sold';

    if (value === 'booked' || value === 'unavailable') {
      return 'Booked';
    }
    return 'Available';
  };

  // Calculating the number of bookings based on status
  const pendingBookings = bookings.filter(
    (booking) =>
      String(booking.bookingStatus || '').toLowerCase() === 'pending'
  ).length;

  const approvedBookings = bookings.filter(
    (booking) =>
      String(booking.bookingStatus || '').toLowerCase() === 'booked'
  ).length;

  // Adding a property
  const handleAddProperty = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.propertyAddress.trim() || !form.ownerContact.trim()) {
      setError('The address and contact number must be provided.');
      return;
    }
    if (images.length === 0) {
      setError('Please select at least one property photo.');
      return;
    }
    if (images.length > 5) {
      setError('Maximum of 5 property photos.');
      return;
    }
    setSubmitting(true);

    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        formData.append(key, value);
      });
      images.forEach((image) => {
        formData.append('propertyImage', image);
      });
      const response = await axios.post(
        `${API_URL}/api/owner/postproperty`,
        formData,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
      alert(response.data.message || 'Property successfully added.');

      setForm(initialForm);
      setImages([]);

      const fileInput = document.getElementById('owner-property-images');
      if (fileInput) {
        fileInput.value = '';
      }
      await fetchOwnerData();
      setTab('list');
    } catch (err) {
      alert(
        err.response?.data?.message ||
        'Failed to add property.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Opening the edit form
  const openEditForm = (property) => {
    setEditingProperty(property);

    setEditForm({
      propertyType: property.propertyType || '',
      propertyAdType: property.propertyAdType || '',
      propertyAddress: property.propertyAddress || '',
      ownerContact: property.ownerContact || '',
      propertyAmt: property.propertyAmt ?? '',
      pricePeriod: property.pricePeriod || 'Monthly',
      additionalInfo: property.additionalInfo || '',
    });
  };

  // Saving property changes
  const handleEditProperty = async (e) => {
    e.preventDefault();

    if (!editingProperty) return;
    setSubmitting(true);
    try {     
      const response = await axios.patch(
        `${API_URL}/api/owner/updateproperty/${editingProperty._id}`,
        {
          ...editForm,
          propertyAmt: Number(editForm.propertyAmt) || 0,
          pricePeriod: editForm.pricePeriod || 'Monthly',
        },
        {
          headers: getHeaders(),
        }
      );
      alert(response.data.message || 'The property has been successfully updated.');

      setEditingProperty(null);
      await fetchOwnerData();
    } catch (err) {
      alert(
        err.response?.data?.message ||
        'Failed to update property.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Deleting a property
  const handleDeleteProperty = async (property) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete the property "${property.propertyAddress}"?`
    );
    if (!confirmed) return;
    try {
      const response = await axios.delete(
        `${API_URL}/api/owner/deleteproperty/${property._id}`,
        {
          headers: getHeaders(),
        }
      );
      alert(response.data.message || 'The property has been successfully deleted.');

      await fetchOwnerData();
    } catch (err) {
      alert(
        err.response?.data?.message ||
        'Failed to delete property.'
      );
    }
  };

  // Changing property status
  const handleStatusChange = async (property, newStatus) => {
    if (updatingPropertyId) return;
    const currentStatus = normalizePropertyStatus(property.isAvailable);
    if (currentStatus === newStatus) return;
    setUpdatingPropertyId(property._id);
    try {
      const response = await axios.patch(
        `${API_URL}/api/owner/updatestatus/${property._id}`,
        {
          isAvailable: newStatus,
        },
        {
          headers: getHeaders(),
        }
      );

      setProperties((previous) =>
        previous.map((item) =>
          item._id === property._id
            ? {
                ...item,
                isAvailable:
                  response.data.data?.isAvailable || newStatus,
              }
            : item
        )
      );
      alert(
        response.data.message ||
        'The property status has been successfully updated.'
      );
    } catch (err) {
      alert(
        err.response?.data?.message ||
        'Failed to update property status.'
      );
    } finally {
      setUpdatingPropertyId('');
    }
  };

  // Accept or decline a booking
  const handleBookingAction = async (booking, nextStatus) => {
    if (processingBookingId) return;
    const actionText =
      nextStatus === 'booked' ? 'approve' : 'reject';
    const confirmed = window.confirm(
      `Are you sure you want to ${actionText} this booking request?`
    );
    if (!confirmed) return;
    setProcessingBookingId(booking._id);
    try {
      const response = await axios.post(
        `${API_URL}/api/owner/handlebookingstatus`,
        {
          bookingId: booking._id,
          propertyId:
            typeof booking.propertId === 'object'
              ? booking.propertId?._id
              : booking.propertId,
          status: nextStatus,
        },
        {
          headers: getHeaders(),
        }
      );
      alert(
        response.data.message ||
        'Booking status successfully updated.'
      );

      await fetchOwnerData();
    } catch (err) {
      alert(
        err.response?.data?.message ||
        'Failed to update booking status.'
      );
    } finally {
      setProcessingBookingId('');
    }
  };

  // Booking status
  const getBookingStatusClass = (status) => {
    const value = String(status || '').toLowerCase();

    if (value === 'booked' || value === 'approved') {
      return 'owner-status-booked';
    }

    if (value === 'pending') {
      return 'owner-status-pending';
    }

    if (value === 'rejected') {
      return 'owner-status-rejected';
    }

    return 'owner-status-neutral';
  };

  // Informasi properti dari booking
  const getBookingProperty = (booking) => {
    if (booking.propertId && typeof booking.propertId === 'object') {
      return booking.propertId;
    }
    return properties.find(
      (property) => property._id === booking.propertId
    );
  };

  return (
    <div className="owner-dashboard">
      {/* SIDEBAR */}
      <aside className="owner-sidebar">
        <div className="owner-brand">
          <span className="owner-brand-icon">P</span>
          <span>PropEase</span>
        </div>
        <div className="owner-sidebar-label">
          OWNER MENU
        </div>
        <nav className="owner-nav">
          <button
            className={tab === 'add' ? 'active' : ''}
            onClick={() => setTab('add')}
          >
            <span>＋</span>
            Add Property
          </button>
          <button
            className={tab === 'list' ? 'active' : ''}
            onClick={() => setTab('list')}
          >
            <span>⌂</span>
            My Properties
          </button>
          <button
            className={tab === 'bookings' ? 'active' : ''}
            onClick={() => setTab('bookings')}
          >
            <span>▤</span>
            Booking Requests
            {pendingBookings > 0 && (
              <small>{pendingBookings}</small>
            )}
          </button>
        </nav>
        <div className="owner-sidebar-bottom">
          <div className="owner-user-profile">
            <div className="owner-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || 'O'}
            </div>
            <div>
              <strong>{user?.name || 'Owner'}</strong>
              <span>Owner Account</span>
            </div>
          </div>
          <button
            className="owner-logout"
            onClick={handleLogout}
          >
            ↪ Log Out
          </button>
        </div>
      </aside>
      {/* MAIN CONTENT */}
      <main className="owner-main">
        {/* TOPBAR */}
        <header className="owner-topbar">
          <div>
            <span>OWNER PORTAL</span>
            <h2>My Dashboard</h2>
          </div>
          <div className="owner-topbar-user">
            <div className="owner-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || 'O'}
            </div>
            <div>
              <strong>{user?.name || 'Owner'}</strong>
              <span>Property Owner</span>
            </div>
          </div>
        </header>
        {/* WELCOME */}
        <section className="owner-welcome">
          <div>
            <span>PROPERTY MANAGEMENT</span>
            <h1>
              Welcome, {user?.name?.split(' ')[0] || 'Owner'}!
            </h1>
            <p>
              Manage properties, monitor booking requests,
              and organize your property information all from a single dashboard.
            </p>
          </div>
          <div className="owner-welcome-decoration">
            ⌂
          </div>
        </section>
        {/* STATISTICS */}
        <section className="owner-stat-grid">
          <div className="owner-stat-card">
            <div className="owner-stat-icon property-stat-icon">
              ⌂
            </div>
            <div>
              <span>Total Properties</span>
              <h3>{properties.length}</h3>
              <small>Properties you manage</small>
            </div>
          </div>
          <div className="owner-stat-card">
            <div className="owner-stat-icon booking-stat-icon">
              ▤
            </div>
            <div>
              <span>Total Bookings</span>
              <h3>{bookings.length}</h3>
              <small>Requests from the Renter</small>
            </div>
          </div>
          <div className="owner-stat-card">
            <div className="owner-stat-icon pending-stat-icon">
              ◷
            </div>
            <div>
              <span>Pending Requests</span>
              <h3>{pendingBookings}</h3>
              <small>{approvedBookings} booking approved</small>
            </div>
          </div>
        </section>
        {/* MAIN SECTION */}
        <section className="owner-content">
          <div className="owner-content-heading">
            <div>
              <span>MANAGE YOUR PROPERTY</span>
              <h2>
                {tab === 'add'
                  ? 'Add New Property'
                  : tab === 'list'
                    ? 'My Properties'
                    : 'Booking Requests'}
              </h2>
              <p>
                {tab === 'add'
                  ? 'Provide the details for the property you wish to display.'
                  : tab === 'list'
                    ? 'View and manage all the properties you have added.'
                    : 'Review and manage booking requests from Renters.'}
              </p>
            </div>
            <div className="owner-tab-switch">
              <button
                className={tab === 'add' ? 'active' : ''}
                onClick={() => setTab('add')}
              >
                Add Property
              </button>
              <button
                className={tab === 'list' ? 'active' : ''}
                onClick={() => setTab('list')}
              >
                My Properties
              </button>
              <button
                className={tab === 'bookings' ? 'active' : ''}
                onClick={() => setTab('bookings')}
              >
                Bookings
              </button>
            </div>
          </div>

          {/* ERROR */}
          {error && (
            <div className="owner-alert">
              {error}
              <button onClick={fetchOwnerData}>
                Try Again
              </button>
            </div>
          )}
          {/* LOADING */}
          {loading ? (
            <div className="owner-empty">
              <div className="owner-loader"></div>
              <p>Loading dashboard data...</p>
            </div>
          ) : (
            <>
              {/* ADD PROPERTY */}
              {tab === 'add' && (
                <form
                  onSubmit={handleAddProperty}
                  className="owner-property-form"
                >
                  <div className="owner-form-section-title">
                    <h3>Property Information</h3>
                    <p>Enter the basic information for your property.</p>
                  </div>
                  <div className="owner-form-grid">
                    <div className="owner-form-group">
                      <label>Property Type</label>
                      <select
                        value={form.propertyType}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            propertyType: e.target.value,
                          })
                        }
                      >
                        <option value="Residential">Residential</option>
                        <option value="Commercial">Commercial</option>
                      </select>
                    </div>
                    <div className="owner-form-group">
                      <label>Ad Type</label>
                      <select
                        value={form.propertyAdType}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            propertyAdType: e.target.value,
                            pricePeriod: prev.pricePeriod || 'Monthly',
                          }))
                        }
                      >
                        <option value="Rent">Rent</option>
                        <option value="Sale">Sale</option>
                      </select>
                    </div>
                    <div className="owner-form-group full-width">
                      <label>Property Address</label>
                      <input
                        type="text"
                        placeholder="Enter the full address of the property"
                        value={form.propertyAddress}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            propertyAddress: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="owner-form-group">
                      <label>Owner Contact Number</label>

                      <input
                        type="tel"
                        placeholder="Example: 081234567890"
                        value={form.ownerContact}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            ownerContact: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="owner-form-group">
                      <label>Property Amount (Rp)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="Enter the property price"
                        value={form.propertyAmt}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            propertyAmt: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
  
                    {form.propertyAdType === 'Rent' && (
                      <div className="owner-form-group">
                        <label>Rental Period</label>
                        <select
                          className="form-select"
                          value={form.pricePeriod}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              pricePeriod: e.target.value,
                            })
                          }
                        >
                          <option value="Daily">Daily</option>
                          <option value="Monthly">Monthly</option>
                          <option value="Yearly">Yearly</option>
                        </select>
                      </div>
                    )}

                    <div className="owner-form-group full-width">
                      <label>Additional Details</label>
                      <textarea
                        rows="4"
                        placeholder="Add a description or other information about the property..."
                        value={form.additionalInfo}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            additionalInfo: e.target.value,
                          })
                        }
                      />
                    </div>

                    <div className="owner-form-group full-width">
                      <label>Property Images</label>
                      <div className="owner-upload-area">
                        <input
                          id="owner-property-images"
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) =>
                            setImages(
                              Array.from(e.target.files || []).slice(0, 5)
                            )
                          }
                        />
                        <div className="upload-content">
                          <span>＋</span>
                          <strong>Choose Property Images</strong>
                          <small>Maximum of 5 property photos.</small>
                        </div>
                      </div>

                      {images.length > 0 && (
                        <div className="owner-selected-files">
                          {images.map((file, index) => (
                            <span key={`${file.name}-${index}`}>
                              {file.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="owner-form-actions">
                    <button
                      type="button"
                      className="owner-reset-button"
                      onClick={() => {
                        setForm(initialForm);
                        setImages([]);
                        const input = document.getElementById(
                          'owner-property-images'
                        );
                        if (input) input.value = '';
                      }}
                    >
                      Reset Form
                    </button>
                    <button
                      type="submit"
                      className="owner-submit-button"
                      disabled={submitting}
                    >
                      {submitting
                        ? 'Submitting...'
                        : 'Publish Property →'}
                    </button>
                  </div>
                </form>
              )}

              {/* MY PROPERTIES */}
              {tab === 'list' && (
                <div className="owner-listings">
                  <div className="owner-listings-header">
                    <span className="owner-total-property">
                      {properties.length} Actual Properties
                    </span>
                  </div>
                  {properties.length === 0 ? (
                    <div className="owner-empty">
                      <span>⌂</span>
                      <h3>No Properties Yet</h3>
                      <p>
                        The properties you add will be displayed here.
                      </p>
                      <button
                        className="owner-empty-action"
                        onClick={() => setTab('add')}
                      >
                        Add Your First Property
                      </button>
                    </div>
                  ) : (
                    <div className="owner-property-grid">
                      {properties.map((property) => {
                        const status = normalizePropertyStatus(
                          property.isAvailable
                        );
                        return (
                          <div
                            className="owner-property-card"
                            key={property._id}
                            onClick={() => setSelectedProperty(property)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                setSelectedProperty(property);
                              }
                            }}
                          >
                            <div className="owner-property-image">
                              <img
                                src={getPropertyImage(property)}
                                alt={property.propertyAddress}
                                onError={(e) => {
                                  e.currentTarget.src =
                                    'https://placehold.co/800x500/eaf1eb/315f50?text=Property+Image';
                                }}
                              />
                              <span
                                className={
                                  status === 'Available'
                                    ? 'owner-property-available'
                                    : 'owner-property-unavailable'
                                }
                              >
                                {status}
                              </span>
                            </div>
                            <div className="owner-property-body">
                              <div className="owner-property-category">
                                {property.propertyType} · {property.propertyAdType}
                              </div>
                              <h3>{property.propertyAddress}</h3>
                              <div className="owner-property-price">
                                {formatPrice(
                                  property.propertyAmt,
                                  property.propertyAdType,
                                  property.pricePeriod
                                )}
                              </div>
                              <p className="owner-property-description">
                                {property.additionalInfo ||
                                  'No additional information available.'}
                              </p>
                              <div className="owner-property-contact">
                                <span>Owner Contact</span>
                                <strong>{property.ownerContact}</strong>
                              </div>
                              <div className="owner-status-control">
                                <label>Property Status</label>
                                <select
                                  value={status}
                                  onClick={(e) => e.stopPropagation()}
                                  onKeyDown={(e) => e.stopPropagation()}
                                  onChange={(e) =>
                                    handleStatusChange(
                                      property,
                                      e.target.value
                                    )
                                  }
                                  disabled={
                                    updatingPropertyId === property._id
                                  }
                                >
                                  <option value="Available">Available</option>
                                  <option value="Booked">Booked</option>
                                  <option value="Sold">Sold</option>
                                </select>
                                {updatingPropertyId === property._id && (
                                  <small>Updating status...</small>
                                )}
                              </div>
                              <div className="owner-property-actions">
                                <button
                                  className="owner-edit-button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openEditForm(property);
                                  }}
                                >
                                  Edit Property
                                </button>
                                <button
                                  className="owner-delete-button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteProperty(property);
                                  }}
                                >
                                  Delete Property
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* BOOKING REQUESTS */}
              {tab === 'bookings' && (
                bookings.length === 0 ? (
                  <div className="owner-empty">
                    <span>▤</span>
                    <h3>No Bookings Yet</h3>
                    <p>
                      Booking requests from renters will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="owner-booking-table-wrapper">
                    <div className="owner-booking-heading">
                      <span className="owner-total-property">
                        {bookings.length} Total Requests
                      </span>
                    </div>

                    <table className="owner-booking-table">
                      <thead>
                        <tr>
                          <th>Booking ID</th>
                          <th>Property</th>
                          <th>Renter</th>
                          <th>Phone</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {bookings.map((booking) => {
                          const property = getBookingProperty(booking);
                          const status = String(
                            booking.bookingStatus || 'pending'
                          ).toLowerCase();
                          const renter =
                            booking.userID && typeof booking.userID === 'object'
                              ? booking.userID
                              : null;
                          const renterName =
                            booking.userName || renter?.name || '-';

                          return (
                            <tr key={booking._id}>
                              <td className="owner-booking-id">
                                {String(booking._id).slice(-8)}
                              </td>
                              <td>
                                {property?.propertyAddress ||
                                  (typeof booking.propertId === 'string'
                                    ? booking.propertId
                                    : '-')}
                              </td>
                              <td>{renterName}</td>
                              <td>{booking.phone || '-'}</td>
                              <td>
                                <span
                                  className={`owner-booking-status ${getBookingStatusClass(status)}`}
                                >
                                  {status}
                                </span>
                              </td>
                              <td>
                                <div className="owner-booking-actions">
                                  <button
                                    type="button"
                                    className="owner-detail-booking-button"
                                    onClick={() => setSelectedBooking(booking)}
                                  >
                                    Detail
                                  </button>

                                  {status === 'pending' && (
                                    <>
                                      <button
                                        type="button"
                                        className="owner-approve-button"
                                        disabled={processingBookingId === booking._id}
                                        onClick={() =>
                                          handleBookingAction(booking, 'booked')
                                        }
                                      >
                                        Approve
                                      </button>
                                      <button
                                        type="button"
                                        className="owner-reject-button"
                                        disabled={processingBookingId === booking._id}
                                        onClick={() =>
                                          handleBookingAction(booking, 'rejected')
                                        }
                                      >
                                        Reject
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )
              )}
            </>
          )}
        </section>

        {/* FOOTER */}
        <footer className="owner-footer">
          © 2026 PropEase. All rights reserved.
        </footer>
      </main>

      {/* BOOKING DETAIL MODAL */}
{selectedBooking && (
  <div
    onClick={() => setSelectedBooking(null)}
    style={{
      position: 'fixed',
      inset: 0,
      zIndex: 1200,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
      background: 'rgba(15, 35, 30, 0.60)',
      backdropFilter: 'blur(4px)',
      overflowY: 'auto',
    }}
  >
    <div
      onClick={(e) => e.stopPropagation()}
      style={{
        width: '100%',
        maxWidth: '680px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#ffffff',
        borderRadius: '18px',
        overflow: 'hidden',
        boxShadow: '0 20px 60px rgba(0,0,0,0.20)',
      }}
    >
      {(() => {
        const booking = selectedBooking;

        const property = getBookingProperty(booking);

        const renter =
          booking.userID && typeof booking.userID === 'object'
            ? booking.userID
            : null;

        const details =
          booking.bookingDetails &&
          typeof booking.bookingDetails === 'object'
            ? booking.bookingDetails
            : {};

        const excludedKeys = [
          '_id',
          '__v',
          'password',
          'token',
          'userID',
          'ownerID',
          'propertId',
        ];

        const detailEntries = Object.entries(details).filter(
          ([key, value]) =>
            !excludedKeys.includes(key) &&
            value !== null &&
            value !== undefined &&
            value !== ''
        );

        const formatLabel = (key) =>
          key
            .replace(/([A-Z])/g, ' $1')
            .replace(/[_-]/g, ' ')
            .replace(/\b\w/g, (letter) => letter.toUpperCase());

        const formatValue = (value) => {
          if (typeof value === 'boolean') {
            return value ? 'Yes' : 'No';
          }

          if (Array.isArray(value)) {
            return value.join(', ');
          }

          if (typeof value === 'object') {
            return JSON.stringify(value);
          }

          return String(value);
        };

        const renderField = (label, value, fullWidth = false) => (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '7px',
              minWidth: 0,
              padding: '13px 15px',
              background: '#f7f9f7',
              border: '1px solid #e9efeb',
              borderRadius: '11px',
              gridColumn: fullWidth ? '1 / -1' : 'auto',
            }}
          >
            <span
              style={{
                color: '#82918a',
                fontSize: '11px',
                fontWeight: 500,
              }}
            >
              {label}
            </span>

            <strong
              style={{
                color: '#263b33',
                fontSize: '13px',
                fontWeight: 600,
                lineHeight: 1.6,
                overflowWrap: 'anywhere',
              }}
            >
              {value || '-'}
            </strong>
          </div>
        );

        const renderSection = (number, title, children) => (
          <section
            style={{
              padding: '20px',
              marginBottom: '18px',
              border: '1px solid #e8efeb',
              borderRadius: '14px',
              background: '#ffffff',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                marginBottom: '17px',
              }}
            >
              <span
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '29px',
                  height: '29px',
                  borderRadius: '9px',
                  background: '#f5efe2',
                  color: '#a88b55',
                  fontSize: '12px',
                  fontWeight: 700,
                }}
              >
                {number}
              </span>

              <h3
                style={{
                  margin: 0,
                  color: '#214b3e',
                  fontSize: '15px',
                  fontWeight: 700,
                }}
              >
                {title}
              </h3>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: '12px',
              }}
            >
              {children}
            </div>
          </section>
        );

        return (
          <>
            {/* HEADER */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '22px 26px',
                borderBottom: '1px solid #edf1ee',
                background: '#fbfcfb',
                flexShrink: 0,
              }}
            >
              <div>
                <span
                  style={{
                    display: 'block',
                    marginBottom: '6px',
                    color: '#8a9a91',
                    fontSize: '10px',
                    fontWeight: 700,
                    letterSpacing: '2px',
                  }}
                >
                  BOOKING MANAGEMENT
                </span>

                <h2
                  style={{
                    margin: 0,
                    color: '#173f34',
                    fontSize: '22px',
                    fontWeight: 700,
                  }}
                >
                  Booking Details
                </h2>

                <p
                  style={{
                    margin: '6px 0 0',
                    color: '#84938d',
                    fontSize: '12px',
                  }}
                >
                  Review renter and booking information.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                style={{
                  width: '36px',
                  height: '36px',
                  border: '1px solid #e4ebe7',
                  borderRadius: '10px',
                  background: '#ffffff',
                  color: '#52675e',
                  fontSize: '22px',
                  cursor: 'pointer',
                }}
              >
                ×
              </button>
            </div>

            {/* CONTENT */}
            <div
              style={{
                padding: '22px 26px 8px',
                overflowY: 'auto',
                flex: 1,
                background: '#ffffff',
              }}
            >
              {/* RENTER INFORMATION */}
              {renderSection('01', 'Renter Information', (
                <>
                  {renderField('NIK', details.nik)}
                  {renderField('Full Name', booking.userName)}
                  {renderField('Email Address', details.email)}
                  {renderField('Phone Number', booking.phone)}

                  {renderField('Place of Birth', details.birthPlace)}

                  {renderField(
                    'Date of Birth',
                    details.birthDate
                      ? new Date(details.birthDate).toLocaleDateString('id-ID')
                      : '-'
                  )}

                  {renderField('Marital Status', details.maritalStatus)}
                  {renderField('Occupation', details.occupation)}

                  {renderField(
                    'Full Domicile Address',
                    details.domicileAddress,
                    true
                  )}

                  {renderField('Booking Purpose', details.bookingPurpose)}

                  {renderField(
                    'Additional Notes',
                    details.notes || '-',
                    true
                  )}
                </>
              ))}

              {/* PROPERTY & BOOKING INFORMATION */}
              {renderSection('02', 'Property & Booking Information', (
                <>
                  {renderField(
                    'Property Address',
                    property?.propertyAddress,
                    true
                  )}

                  {renderField(
                    'Property Type',
                    property?.propertyType
                  )}

                  {renderField(
                    'Ad Type',
                    property?.propertyAdType
                  )}

                  {renderField(
                    'Booking Status',
                    booking.bookingStatus || 'pending'
                  )}

                  {renderField(
                    'Submitted Date',
                    booking.createdAt
                      ? new Date(booking.createdAt).toLocaleString('id-ID')
                      : '-',
                    true
                  )}
                </>
              ))}

              {/* ADDITIONAL RENTER DETAILS */}
              {detailEntries.length > 0 &&
                renderSection('03', 'Additional Renter Details', (
                  <>
                    {detailEntries.map(([key, value]) =>
                      renderField(
                        formatLabel(key),
                        formatValue(value)
                      )
                    )}
                  </>
                ))}
            </div>

            {/* FOOTER ACTIONS */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                flexWrap: 'wrap',
                gap: '10px',
                padding: '17px 26px',
                borderTop: '1px solid #edf1ee',
                background: '#fbfcfb',
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                className="owner-reset-button"
                onClick={() => setSelectedBooking(null)}
              >
                Close
              </button>

              {String(booking.bookingStatus).toLowerCase() === 'pending' && (
                <>
                  <button
                    type="button"
                    className="owner-reject-button"
                    disabled={processingBookingId === booking._id}
                    onClick={() =>
                      handleBookingAction(booking, 'rejected')
                    }
                  >
                    Reject
                  </button>

                  <button
                    type="button"
                    className="owner-approve-button"
                    disabled={processingBookingId === booking._id}
                    onClick={() =>
                      handleBookingAction(booking, 'booked')
                    }
                  >
                    Approve Booking
                  </button>
                </>
              )}
            </div>
          </>
        );
      })()}
    </div>
  </div>
)}

      {/* PROPERTY DETAIL MODAL */}
        {selectedProperty && (
          <div
            className="owner-modal-overlay"
            onClick={() => setSelectedProperty(null)}
          >
            <div
              className="owner-detail-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="owner-modal-header">
                <div>
                  <span>PROPERTY INFORMATION</span>
                  <h2>Property Details</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProperty(null)}
                >
                  ×
                </button>
              </div>
              <div className="owner-detail-image">
                <img
                  src={getPropertyImage(selectedProperty)}
                  alt={selectedProperty.propertyAddress}
                  onError={(e) => {
                    e.currentTarget.src =
                      'https://placehold.co/800x500/eaf1eb/315f50?text=Property+Image';
                  }}
                />
              </div>
              <div className="owner-detail-content">
                <div className="owner-detail-heading">
                  <div>
                    <span>
                      {selectedProperty.propertyType} · {selectedProperty.propertyAdType}
                    </span>
                    <h3>{selectedProperty.propertyAddress}</h3>
                  </div>
                  <span
                    className={
                      normalizePropertyStatus(selectedProperty.isAvailable) === 'Available'
                        ? 'owner-property-available'
                        : 'owner-property-unavailable'
                    }
                  >
                    {normalizePropertyStatus(selectedProperty.isAvailable)}
                  </span>
                </div>
                <div className="owner-detail-price">
                  {formatPrice(
                    selectedProperty.propertyAmt,
                    selectedProperty.propertyAdType,
                    selectedProperty.pricePeriod
                  )}
                </div>
                <div className="owner-detail-grid">
                  <div className="owner-detail-item">
                    <span>Property Type</span>
                    <strong>{selectedProperty.propertyType}</strong>
                  </div>
                  <div className="owner-detail-item">
                    <span>Ad Type</span>
                    <strong>{selectedProperty.propertyAdType}</strong>
                  </div>
                  <div className="owner-detail-item">
                    <span>Price Period</span>
                    <strong>
                      {selectedProperty.propertyAdType === 'Rent'
                        ? selectedProperty.pricePeriod || 'Monthly'
                        : 'Fixed Price'}
                    </strong>
                  </div>
                  <div className="owner-detail-item">
                    <span>Owner Contact</span>
                    <strong>{selectedProperty.ownerContact}</strong>
                  </div>
                  <div className="owner-detail-item full-width">
                    <span>Property Address</span>
                    <strong>{selectedProperty.propertyAddress}</strong>
                  </div>
                  <div className="owner-detail-item full-width">
                    <span>Additional Information</span>
                    <p>
                      {selectedProperty.additionalInfo ||
                        'No additional information available.'}
                    </p>
                  </div>
                </div>
                <div className="owner-detail-actions">
                  <button
                    className="owner-reset-button"
                    onClick={() => setSelectedProperty(null)}
                  >
                    Close
                  </button>
                  <button
                    className="owner-submit-button"
                    onClick={() => {
                      const property = selectedProperty;
                      setSelectedProperty(null);
                      openEditForm(property);
                    }}
                  >
                    Edit Property
                  </button>
                </div>
              </div>
            </div>
          </div>
)}
      {/* EDIT PROPERTY MODAL */}
      {editingProperty && (
        <div className="owner-modal-overlay">
          <div className="owner-edit-modal">
            <div className="owner-modal-header">
              <div>
                <span>PROPERTY MANAGEMENT</span>
                <h2>Edit Property</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingProperty(null)}
              >
                ×
              </button>
            </div>
            <form onSubmit={handleEditProperty}>
              <div className="owner-form-grid">
                <div className="owner-form-group">
                  <label>Property Type</label>
                  <select
                    value={editForm.propertyType}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        propertyType: e.target.value,
                      })
                    }
                  >
                    <option value="Residential">Residential</option>
                    <option value="Commercial">Commercial</option>
                  </select>
                </div>
                <div className="owner-form-group">
                  <label>Ad Type</label>
                  <select
                    value={editForm.propertyAdType}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        propertyAdType: e.target.value,
                      })
                    }
                  >
                    <option value="Rent">Rent</option>
                    <option value="Sale">Sale</option>
                  </select>
                </div>
                <div className="owner-form-group full-width">
                  <label>Property Address</label>
                  <input
                    type="text"
                    value={editForm.propertyAddress}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        propertyAddress: e.target.value,
                      })
                    }
                    required
                  />
                </div>
                <div className="owner-form-group">
                  <label>Owner Contact</label>
                  <input
                    type="tel"
                    value={editForm.ownerContact}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        ownerContact: e.target.value,
                      })
                    }
                    required
                  />
                </div>
                <div className="owner-form-group">
                  <label>
                    {editForm.propertyAdType === 'Rent'
                      ? 'Rental Price (Rp)'
                      : 'Selling Price (Rp)'}
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Enter the property price"
                    value={editForm.propertyAmt}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        propertyAmt: e.target.value,
                      })
                    }
                    required
                  />
                </div>
                {editForm.propertyAdType === 'Rent' && (
                  <div className="owner-form-group">
                    <label>Rental Period</label>
                    <select
                      value={editForm.pricePeriod}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          pricePeriod: e.target.value,
                        })
                      }
                    >
                      <option value="Daily">Daily</option>
                      <option value="Monthly">Monthly</option>
                      <option value="Yearly">Yearly</option>
                    </select>
                  </div>
                )}
                <div className="owner-form-group full-width">
                  <label>Additional Details</label>
                  <textarea
                    rows="4"
                    value={editForm.additionalInfo}
                    onChange={(e) =>
                      setEditForm({
                        ...editForm,
                        additionalInfo: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
              <div className="owner-form-actions">
                <button
                  type="button"
                  className="owner-reset-button"
                  onClick={() => setEditingProperty(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="owner-submit-button"
                  disabled={submitting}
                >
                  {submitting ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerHome;