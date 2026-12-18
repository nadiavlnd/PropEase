import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import './AdminHome.css';

const API_URL = 'http://localhost:8000';

const AdminHome = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const [activeMenu, setActiveMenu] = useState('dashboard');
  const [users, setUsers] = useState([]);
  const [properties, setProperties] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [propertyFilter, setPropertyFilter] = useState('All');
  const [bookingFilter, setBookingFilter] = useState('All');

  const headers = {
    Authorization: `Bearer ${token}`,
  };

  // FETCH DATA
  const fetchAdminData = async () => {
    setLoading(true);
    setError('');

    try {
      const results = await Promise.allSettled([
        axios.get(`${API_URL}/api/admin/getallusers`, { headers }),
        axios.get(`${API_URL}/api/admin/getallproperties`, { headers }),
        axios.get(`${API_URL}/api/admin/getallbookings`, { headers }),
      ]);

      const [userResult, propertyResult, bookingResult] = results;

      if (userResult.status === 'fulfilled') {
        setUsers(userResult.value.data.data || []);
      } else {
        setError('Failed to retrieve user data.');
      }

      if (propertyResult.status === 'fulfilled') {
        setProperties(propertyResult.value.data.data || []);
      }

      if (bookingResult.status === 'fulfilled') {
        setBookings(bookingResult.value.data.data || []);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'An error occurred while retrieving data.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }

    fetchAdminData();
  }, []);

  // STATISTICS
  const totalOwner = users.filter(
    (u) => u.type === 'Owner'
  ).length;

  const totalRenter = users.filter(
    (u) => u.type === 'Renter'
  ).length;

  const totalAdmin = users.filter(
    (u) => u.type === 'Admin'
  ).length;

  const pendingOwner = users.filter(
    (u) => u.type === 'Owner' && u.granted !== 'granted'
  ).length;

  const pendingBookings = bookings.filter(
    (b) => b.bookingStatus === 'pending'
  ).length;

  const bookedBookings = bookings.filter(
    (b) => b.bookingStatus === 'booked'
  ).length;

  const rejectedBookings = bookings.filter(
    (b) => b.bookingStatus === 'rejected'
  ).length;

  const availableProperties = properties.filter(
    (p) => p.isAvailable === 'Available'
  ).length;

  const bookedProperties = properties.filter(
    (p) => p.isAvailable === 'Booked'
  ).length;

  const soldProperties = properties.filter(
    (p) => p.isAvailable === 'Sold'
  ).length;

  // OWNER APPROVAL
  const toggleGrant = async (selectedUser) => {
    const nextStatus =
      selectedUser.granted === 'granted'
        ? 'ungranted'
        : 'granted';

    const actionText =
      nextStatus === 'granted' ? 'approve' : 'ungranted';

    if (!window.confirm(
      `Are you sure you want to ${actionText} Owner account ${selectedUser.name}?`
    )) return;

    try {
      await axios.post(
        `${API_URL}/api/admin/handlestatus`,
        {
          userid: selectedUser._id,
          status: nextStatus,
        },
        { headers }
      );

      alert('The Owner approval status has been successfully updated.');
      fetchAdminData();
    } catch (err) {
      alert(
        err.response?.data?.message ||
        'Failed to update Owner status.'
      );
    }
  };

  // LOGOUT
  const handleLogout = () => {
    if (window.confirm('Are you sure you want to exit?')) {
      localStorage.clear();
      navigate('/');
    }
  };

  // FILTER USERS
  const filteredUsers = useMemo(() => {
    return users.filter((u) => {
      const keyword = search.toLowerCase();

      const matchSearch =
        (u.name || '').toLowerCase().includes(keyword) ||
        (u.email || '').toLowerCase().includes(keyword) ||
        (u._id || '').toLowerCase().includes(keyword);

      const matchRole =
        roleFilter === 'All' || u.type === roleFilter;

      const matchApproval =
        activeMenu !== 'approval' ||
        (u.type === 'Owner' && u.granted !== 'granted');

      return matchSearch && matchRole && matchApproval;
    });
  }, [users, search, roleFilter, activeMenu]);

  // FILTER PROPERTIES
  const filteredProperties = properties.filter((p) => {
    const keyword = search.toLowerCase();

    const matchSearch =
      (p.propertyAddress || '').toLowerCase().includes(keyword) ||
      (p.ownerName || '').toLowerCase().includes(keyword) ||
      (p.propertyType || '').toLowerCase().includes(keyword);

    const matchStatus =
      propertyFilter === 'All' ||
      p.isAvailable === propertyFilter;

    return matchSearch && matchStatus;
  });

  // FILTER BOOKINGS
  const filteredBookings = bookings.filter((b) => {
    const keyword = search.toLowerCase();

    const matchSearch =
      (b.userName || '').toLowerCase().includes(keyword) ||
      (b._id || '').toLowerCase().includes(keyword);

    const matchStatus =
      bookingFilter === 'All' ||
      b.bookingStatus === bookingFilter;

    return matchSearch && matchStatus;
  });

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };

  const formatDate = (date) => {
    if (!date) return '-';

    return new Date(date).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const statusBadge = (status) => {
    const statusMap = {
      granted: 'success',
      ungranted: 'warning',
      Available: 'success',
      Booked: 'primary',
      Sold: 'secondary',
      pending: 'warning',
      booked: 'success',
      rejected: 'danger',
      cancelled: 'secondary',
    };

    return (
      <span className={`badge bg-${statusMap[status] || 'secondary'}`}>
        {status || 'Unknown'}
      </span>
    );
  };

  // SIDEBAR MENU
 const menus = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: 'bi-grid-1x2-fill',
    },
    {
      id: 'users',
      label: 'User Management',
      icon: 'bi-people-fill',
    },
    {
      id: 'approval',
      label: 'Owner Approval',
      icon: 'bi-person-check-fill',
      count: pendingOwner,
    },
    {
      id: 'properties',
      label: 'Property Management',
      icon: 'bi-houses-fill',
    },
    {
      id: 'bookings',
      label: 'Booking Monitoring',
      icon: 'bi-calendar-check-fill',
    },
    {
      id: 'activity',
      label: 'System Activity',
      icon: 'bi-activity',
    },
  ];

  // REUSABLE STAT CARD
  const StatCard = ({ title, value, icon, color, subtitle }) => (
    <div className="col-12 col-sm-6 col-xl-3">
      <div className="admin-stat-card h-100">
        <div className="d-flex justify-content-between align-items-center">
          <div>
            <p className="text-secondary mb-2">{title}</p>
            <h3 className="fw-bold mb-1">{value}</h3>
            <small className="text-secondary">{subtitle}</small>
          </div>
          <div className={`stat-icon ${color}`}>
            <i className={`bi ${icon}`}></i>
          </div>
        </div>
      </div>
    </div>
  );

  // DASHBOARD
  const renderDashboard = () => (
    <>
      <div className="mb-4">
        <h4 className="fw-bold mb-1">Dashboard Overview</h4>
        <p className="text-secondary mb-0">
          Summary of information and activities on the PropEase platform.
        </p>
      </div>

      <div className="row g-3 mb-4">
        <StatCard
          title="Total Users"
          value={users.length}
          icon="bi-people"
          color="blue"
          subtitle="All registered accounts"
        />
        <StatCard
          title="Total Owners"
          value={totalOwner}
          icon="bi-person-badge"
          color="purple"
          subtitle="Property owner"
        />
        <StatCard
          title="Total Renters"
          value={totalRenter}
          icon="bi-person"
          color="green"
          subtitle="Property seeker"
        />
        <StatCard
          title="Awaiting Approval"
          value={pendingOwner}
          icon="bi-person-exclamation"
          color="orange"
          subtitle="Owner account has not been approved"
        />
      </div>

      <div className="row g-3 mb-4">
        <StatCard
          title="Total Properties"
          value={properties.length}
          icon="bi-house"
          color="blue"
          subtitle="Listed property"
        />
        <StatCard
          title="Total Bookings"
          value={bookings.length}
          icon="bi-calendar-check"
          color="purple"
          subtitle="All booking requests"
        />
        <StatCard
          title="Booking Pending"
          value={pendingBookings}
          icon="bi-clock-history"
          color="orange"
          subtitle="All booking requests"
        />
        <StatCard
          title="Booking Successful"
          value={bookedBookings}
          icon="bi-check-circle"
          color="green"
          subtitle="Booking status is booked"
        />
      </div>

      <div className="row g-3">
        <div className="col-lg-6">
          <div className="admin-panel h-100">
            <h6 className="fw-bold mb-4">User Composition</h6>

            {[
              { label: 'Owner', value: totalOwner, color: '#8b5cf6' },
              { label: 'Renter', value: totalRenter, color: '#22c55e' },
              { label: 'Admin', value: totalAdmin, color: '#3b82f6' },
            ].map((item) => {
              const percentage = users.length
                ? (item.value / users.length) * 100
                : 0;

              return (
                <div className="mb-4" key={item.label}>
                  <div className="d-flex justify-content-between mb-2">
                    <span>{item.label}</span>
                    <span>{item.value} users</span>
                  </div>

                  <div className="progress admin-progress">
                    <div
                      className="progress-bar"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="col-lg-6">
          <div className="admin-panel h-100">
            <h6 className="fw-bold mb-4">Property Summary</h6>

            {[
              { label: 'Available', value: availableProperties },
              { label: 'Booked', value: bookedProperties },
              { label: 'Sold', value: soldProperties },
            ].map((item) => (
              <div
                className="d-flex justify-content-between align-items-center border-bottom border-secondary py-3"
                key={item.label}
              >
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
            ))}

            <div className="d-flex justify-content-between mt-3">
              <span className="text-secondary">Total Properties</span>
              <strong>{properties.length}</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="admin-panel mt-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="fw-bold mb-0">Latest User</h6>
          <button
            className="btn btn-sm btn-outline-primary"
            onClick={() => setActiveMenu('users')}
          >
            Show All
          </button>
        </div>

        <div className="table-responsive">
          <table className="table admin-table align-middle">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {users.slice(-5).reverse().map((u) => (
                <tr key={u._id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.type}</td>
                  <td>
                    {u.type === 'Owner'
                      ? statusBadge(u.granted)
                      : statusBadge('granted')}
                  </td>
                </tr>
              ))}

              {users.length === 0 && (
                <tr>
                  <td colSpan="4" className="text-center text-secondary">
                    No user data yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  // USER MANAGEMENT
 const renderUsers = () => (
    <>
      <div className="mb-4">
        <h4 className="fw-bold mb-1">User Management</h4>
        <p className="text-secondary">
          Manage and monitor all accounts registered on PropEase.
        </p>
      </div>

      <div className="admin-panel">
        <div className="row g-2 mb-4">
          <div className="col-md-8">
            <input
              className="form-control admin-input"
              placeholder="Search for a name, email, or User ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="col-md-4">
            <select
              className="form-select admin-input"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="All">All Role</option>
              <option value="Admin">Admin</option>
              <option value="Owner">Owner</option>
              <option value="Renter">Renter</option>
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table admin-table align-middle">
            <thead>
              <tr>
                <th>User ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((u) => (
                <tr key={u._id}>
                  <td className="small">{u._id}</td>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>{u.type}</td>
                  <td>
                    {u.type === 'Owner'
                      ? statusBadge(u.granted)
                      : statusBadge('granted')}
                  </td>
                  <td>
                    {u.type === 'Owner' ? (
                      <button
                        className={`btn btn-sm ${
                          u.granted === 'granted'
                            ? 'btn-outline-danger'
                            : 'btn-success'
                        }`}
                        onClick={() => toggleGrant(u)}
                      >
                        {u.granted === 'granted' ? 'Ungrant' : 'Grant'}
                      </button>
                    ) : (
                      <span className="text-secondary">-</span>
                    )}
                  </td>
                </tr>
              ))}

              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center text-secondary py-4">
                    User not found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  // OWNER APPROVAL
  const renderApproval = () => (
    <>
      <div className="mb-4">
        <h4 className="fw-bold mb-1">Owner Approval</h4>
        <p className="text-secondary">
          Review and grant access approval to the Owner account.
        </p>
      </div>

      <div className="admin-panel">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="fw-bold mb-0">List Awaiting Approval</h6>
          <span className="badge bg-warning text-dark">
            {pendingOwner} Waiting
          </span>
        </div>

        <div className="table-responsive">
          <table className="table admin-table align-middle">
            <thead>
              <tr>
                <th>Owner Name</th>
                <th>Email</th>
                <th>User ID</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users
                .filter((u) => u.type === 'Owner')
                .map((u) => (
                  <tr key={u._id}>
                    <td>{u.name}</td>
                    <td>{u.email}</td>
                    <td className="small">{u._id}</td>
                    <td>{statusBadge(u.granted)}</td>
                    <td>
                      <button
                        className={`btn btn-sm ${
                          u.granted === 'granted'
                            ? 'btn-outline-danger'
                            : 'btn-success'
                        }`}
                        onClick={() => toggleGrant(u)}
                      >
                        {u.granted === 'granted' ? 'Ungrant' : 'Grant'}
                      </button>
                    </td>
                  </tr>
                ))}

              {totalOwner === 0 && (
                <tr>
                  <td colSpan="5" className="text-center text-secondary py-4">
                    No Owner account yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  // PROPERTY MANAGEMENT
  const renderProperties = () => (
    <>
      <div className="mb-4">
        <h4 className="fw-bold mb-1">Property Management</h4>
        <p className="text-secondary">
          Monitor all properties published by the Owner.
        </p>
      </div>

      <div className="admin-panel">
        <div className="row g-2 mb-4">
          <div className="col-md-8">
            <input
              className="form-control admin-input"
              placeholder="Find the address or the owners name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="col-md-4">
            <select
              className="form-select admin-input"
              value={propertyFilter}
              onChange={(e) => setPropertyFilter(e.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Available">Available</option>
              <option value="Booked">Booked</option>
              <option value="Sold">Sold</option>
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table admin-table align-middle">
            <thead>
              <tr>
                <th>Property</th>
                <th>Address</th>
                <th>Owner</th>
                <th>Type</th>
                <th>Types of Advertisements</th>
                <th>Price</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredProperties.map((p) => (
                <tr key={p._id}>
                  <td className="small">{p._id}</td>
                  <td>{p.propertyAddress}</td>
                  <td>{p.ownerName || '-'}</td>
                  <td>{p.propertyType}</td>
                  <td>{p.propertyAdType}</td>
                  <td>{formatCurrency(p.propertyAmt)}</td>
                  <td>{statusBadge(p.isAvailable)}</td>
                </tr>
              ))}

              {filteredProperties.length === 0 && (
                <tr>
                  <td colSpan="7" className="text-center text-secondary py-4">
                    No property data available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  // BOOKING MONITORING
  const renderBookings = () => (
    <>
      <div className="mb-4">
        <h4 className="fw-bold mb-1">Monitoring Booking</h4>
        <p className="text-secondary">
          Monitor property booking activity by renters.
        </p>
      </div>

      <div className="row g-3 mb-4">
        <StatCard
          title="Total Booking"
          value={bookings.length}
          icon="bi-calendar"
          color="blue"
          subtitle="All requests"
        />
        <StatCard
          title="Pending"
          value={pendingBookings}
          icon="bi-clock"
          color="orange"
          subtitle="Awaiting a decision"
        />
        <StatCard
          title="Booked"
          value={bookedBookings}
          icon="bi-check-circle"
          color="green"
          subtitle="Successfully confirmed"
        />
        <StatCard
          title="Rejected"
          value={rejectedBookings}
          icon="bi-x-circle"
          color="purple"
          subtitle="Request rejected"
        />
      </div>

      <div className="admin-panel">
        <div className="row g-2 mb-4">
          <div className="col-md-8">
            <input
              className="form-control admin-input"
              placeholder="Search for Renter name or Booking ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="col-md-4">
            <select
              className="form-select admin-input"
              value={bookingFilter}
              onChange={(e) => setBookingFilter(e.target.value)}
            >
              <option value="All">All Status</option>
              <option value="pending">Pending</option>
              <option value="booked">Booked</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div className="table-responsive">
          <table className="table admin-table align-middle">
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Renter Name</th>
                <th>Property ID</th>
                <th>Owner ID</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredBookings.map((b) => (
                <tr key={b._id}>
                  <td className="small">{b._id}</td>
                  <td>{b.userName || '-'}</td>
                  <td className="small">
                    {b.propertId?._id || b.propertId || '-'}
                  </td>
                  <td className="small">
                    {b.ownerID?._id || b.ownerID || '-'}
                  </td>
                  <td>{formatDate(b.createdAt)}</td>
                  <td>{statusBadge(b.bookingStatus)}</td>
                </tr>
              ))}

              {filteredBookings.length === 0 && (
                <tr>
                  <td colSpan="6" className="text-center text-secondary py-4">
                    No booking data available.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );

  // SYSTEM ACTIVITY
  const renderActivity = () => (
    <>
      <div className="mb-4">
        <h4 className="fw-bold mb-1">System Activity</h4>
        <p className="text-secondary">
          Information on activities taking place on the PropEase platform.
        </p>
      </div>

      <div className="admin-panel text-center py-5">
        <i className="bi bi-activity display-3 text-primary"></i>
        <h5 className="fw-bold mt-3">Activity Logging Not Yet Available</h5>
        <p className="text-secondary mx-auto" style={{ maxWidth: '500px' }}>
          This menu is designed to display the activity history of Admins,
          Owners, and Renters. The data will become available once an
          activity logging system is added to the backend.
        </p>
      </div>
    </>
  );

  // PAGE TITLE
  const pageTitle = {
    dashboard: 'Dashboard',
    users: 'User Management',
    approval: 'Owner Approval',
    properties: 'Property Management',
    bookings: 'Monitoring Booking',
    activity: 'System Activity',
  };

  return (
    <div className="admin-layout">
      {/* SIDEBAR */}
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="brand-icon">
            <i className="bi bi-buildings-fill"></i>
          </div>
          <div>
            <h5 className="mb-0 fw-bold">PropEase</h5>
            <small>Administration</small>
          </div>
        </div>

        <div className="sidebar-label">MAIN MENU</div>

        <nav className="admin-nav">
          {menus.map((menu) => (
            <button
              key={menu.id}
              className={`admin-nav-item ${
                activeMenu === menu.id ? 'active' : ''
              }`}
              onClick={() => {
                setActiveMenu(menu.id);
                setSearch('');
              }}
            >
              <i className={`bi ${menu.icon}`}></i>
              <span>{menu.label}</span>

              {menu.count > 0 && (
                <span className="sidebar-count">{menu.count}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="admin-profile">
            <div className="profile-avatar">
              {(user.name || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="overflow-hidden">
              <div className="fw-semibold text-truncate">
                {user.name || 'Administrator'}
              </div>
              <small>Administrator</small>
            </div>
          </div>

          <button
            className="admin-logout"
            onClick={handleLogout}
          >
            <i className="bi bi-box-arrow-right"></i>
            Log Out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <h5 className="fw-bold mb-1">
              {pageTitle[activeMenu]}
            </h5>
            <small className="text-secondary">
              PropEase Admin Management System
            </small>
          </div>

          <button
            className="btn btn-outline-primary btn-sm"
            onClick={fetchAdminData}
            disabled={loading}
          >
            <i className="bi bi-arrow-clockwise me-2"></i>
            {loading ? 'Memuat...' : 'Refresh Data'}
          </button>
        </header>

        <section className="admin-content">
          {error && (
            <div className="alert alert-danger">
              {error}
            </div>
          )}

          {loading && (
            <div className="text-center py-3">
              <div className="spinner-border text-primary"></div>
              <p className="text-secondary mt-2">Loading data...</p>
            </div>
          )}

          {!loading && (
            <>
              {activeMenu === 'dashboard' && renderDashboard()}
              {activeMenu === 'users' && renderUsers()}
              {activeMenu === 'approval' && renderApproval()}
              {activeMenu === 'properties' && renderProperties()}
              {activeMenu === 'bookings' && renderBookings()}
              {activeMenu === 'activity' && renderActivity()}
            </>
          )}
        </section>

        <footer className="admin-footer">
          © {new Date().getFullYear()} PropEase. All Rights Reserved.
        </footer>
      </main>
    </div>
  );
};

// STYLES
const styles = `
.admin-layout {
  min-height: 100vh;
  display: flex;
  background: #1e2329;
  color: #f8fafc;
  font-family: Arial, sans-serif;
}

.admin-sidebar {
  width: 255px;
  min-width: 255px;
  background: #171b21;
  border-right: 1px solid #303741;
  display: flex;
  flex-direction: column;
  padding: 24px 16px;
}

.admin-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 10px 30px;
}

.admin-brand h5 {
  color: #fff;
  letter-spacing: .3px;
}

.admin-brand small,
.admin-profile small {
  color: #8b96a5;
}

.brand-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: #2563eb;
  display: grid;
  place-items: center;
  font-size: 21px;
}

.sidebar-label {
  color: #778293;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.4px;
  padding: 0 12px 12px;
}

.admin-nav {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.admin-nav-item {
  border: 0;
  background: transparent;
  color: #aab4c2;
  width: 100%;
  text-align: left;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border-radius: 8px;
  font-size: 13px;
  transition: .2s;
}

.admin-nav-item:hover {
  background: #252d38;
  color: #fff;
}

.admin-nav-item.active {
  color: #fff;
  background: #2563eb;
}

.admin-nav-item i {
  font-size: 17px;
}

.sidebar-count {
  margin-left: auto;
  background: #f59e0b;
  color: #171b21;
  padding: 2px 7px;
  border-radius: 20px;
  font-size: 11px;
  font-weight: 700;
}

.sidebar-bottom {
  margin-top: auto;
  padding-top: 25px;
}

.admin-profile {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 8px;
  border-top: 1px solid #303741;
  font-size: 12px;
}

.profile-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #334155;
  display: grid;
  place-items: center;
  font-weight: 700;
  color: #fff;
}

.admin-logout {
  width: 100%;
  border: 1px solid #743b42;
  background: transparent;
  color: #f87171;
  border-radius: 7px;
  padding: 10px;
  text-align: left;
  font-size: 13px;
}

.admin-logout i {
  margin-right: 10px;
}

.admin-logout:hover {
  background: #7f1d1d;
  color: #fff;
}

.admin-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.admin-topbar {
  min-height: 85px;
  padding: 18px 30px;
  background: #222831;
  border-bottom: 1px solid #303741;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.admin-content {
  padding: 28px 30px;
  flex: 1;
}

.admin-stat-card,
.admin-panel {
  background: #292f38;
  border: 1px solid #3b434e;
  border-radius: 10px;
  padding: 20px;
}

.admin-stat-card h3 {
  font-size: 27px;
  color: #fff;
}

.admin-stat-card p {
  font-size: 13px;
}

.stat-icon {
  width: 46px;
  height: 46px;
  display: grid;
  place-items: center;
  border-radius: 12px;
  font-size: 21px;
}

.stat-icon.blue {
  background: #1e3a8a;
  color: #93c5fd;
}

.stat-icon.purple {
  background: #4c1d95;
  color: #c4b5fd;
}

.stat-icon.green {
  background: #14532d;
  color: #86efac;
}

.stat-icon.orange {
  background: #78350f;
  color: #fcd34d;
}

.admin-progress {
  height: 8px;
  background: #414956;
}

.admin-table {
  color: #e5e7eb;
  margin-bottom: 0;
  font-size: 13px;
}

.admin-table thead th {
  background: #343c47;
  color: #fff;
  border-color: #48515d;
  white-space: nowrap;
  font-weight: 600;
}

.admin-table td {
  background: #292f38;
  color: #dbe1e9;
  border-color: #414956;
  vertical-align: middle;
}

.admin-table tbody tr:hover td {
  background: #343c47;
}

.admin-input {
  background: #20262e;
  color: #fff;
  border-color: #46505d;
  font-size: 13px;
}

.admin-input:focus {
  background: #20262e;
  color: #fff;
  border-color: #3b82f6;
  box-shadow: 0 0 0 .2rem rgba(59,130,246,.15);
}

.admin-input option {
  background: #20262e;
}

.admin-footer {
  padding: 18px 30px;
  text-align: center;
  color: #7d8998;
  font-size: 11px;
  border-top: 1px solid #303741;
}

@media (max-width: 900px) {
  .admin-sidebar {
    width: 215px;
    min-width: 215px;
  }

  .admin-content {
    padding: 20px 16px;
  }

  .admin-topbar {
    padding: 16px;
  }
}

@media (max-width: 650px) {
  .admin-layout {
    flex-direction: column;
  }

  .admin-sidebar {
    width: 100%;
    min-width: 100%;
    padding: 15px;
  }

  .admin-brand {
    padding-bottom: 15px;
  }

  .admin-nav {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .admin-nav-item {
    font-size: 11px;
    padding: 10px 7px;
    gap: 7px;
  }

  .sidebar-bottom {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    padding-top: 15px;
  }

  .admin-profile {
    border: 0;
    min-width: 0;
  }

  .admin-logout {
    width: auto;
    white-space: nowrap;
  }

  .admin-topbar {
    gap: 10px;
  }

  .admin-topbar h5 {
    font-size: 16px;
  }
}
`;

const AdminHomeWithStyles = () => (
  <>
    <style>{styles}</style>
    <AdminHome />
  </>
);

export default AdminHome;