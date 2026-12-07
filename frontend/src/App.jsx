
import { useEffect, useState } from 'react';
import {
  Users, UserCheck, UserX, Search, Plus,
  LayoutDashboard, Building2, Pencil, Trash2,
  ChevronLeft, ChevronRight, Eye, MoreHorizontal,
  CalendarDays, Mail, RefreshCw, X, BriefcaseBusiness
} from 'lucide-react';

const API = 'http://localhost:5000/api';

const emptyForm = {
  name: '',
  email: '',
  jobTitle: '',
  department: '',
  joiningDate: '',
  isActive: true
};

function initials(name = '') {
  return name.split(' ').filter(Boolean).slice(0, 2)
    .map(x => x[0]).join('').toUpperCase();
}

function dateLabel(value) {
  return value
    ? new Date(value).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : '—';
}

export default function App() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState({
    total: 0, active: 0, inactive: 0
  });

  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [viewing, setViewing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  // Admin login
  const [isLoggedIn, setIsLoggedIn] = useState(
    localStorage.getItem('isLoggedIn') === 'true'
  );
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  async function api(path, options = {}) {
    const response = await fetch(`${API}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || 'Something went wrong.');
    }

    return data;
  }

  async function loadDepartments() {
    try {
      setDepartments(await api('/departments'));
    } catch (e) {
      setError(e.message);
    }
  }

  async function loadEmployees() {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({
        search,
        department,
        status,
        page: String(page),
        limit: '8'
      });

      const data = await api(`/employees?${params}`);
      setEmployees(data.employees);
      setPages(Math.max(1, data.pages));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadStats() {
    try {
      const [all, active, inactive] = await Promise.all([
        api('/employees?limit=1'),
        api('/employees?status=active&limit=1'),
        api('/employees?status=inactive&limit=1')
      ]);

      setStats({
        total: all.total,
        active: active.total,
        inactive: inactive.total
      });
    } catch (e) {
      // Main list shows the connection error.
    }
  }

  useEffect(() => {
    loadDepartments();
  }, []);

  useEffect(() => {
    loadEmployees();
  }, [search, department, status, page]);

  useEffect(() => {
    loadStats();
  }, [employees]);

  // Login function
  function handleLogin(e) {
    e.preventDefault();

    if (
      loginEmail === 'admin@gmail.com' &&
      loginPassword === 'admin123'
    ) {
      localStorage.setItem('isLoggedIn', 'true');
      setIsLoggedIn(true);
      setLoginError('');
    } else {
      setLoginError('Invalid email or password.');
    }
  }

  // Logout function
  function handleLogout() {
    localStorage.removeItem('isLoggedIn');
    setIsLoggedIn(false);
    setLoginEmail('');
    setLoginPassword('');
    setLoginError('');
  }

  function openAdd() {
    setEditing(null);
    setForm({
      ...emptyForm,
      department: departments[0]?._id || ''
    });
    setNotice('');
    setModal(true);
  }

  function openEdit(employee) {
    setEditing(employee._id);
    setForm({
      name: employee.name,
      email: employee.email,
      jobTitle: employee.jobTitle,
      department: employee.department?._id || '',
      joiningDate: employee.joiningDate?.slice(0, 10) || '',
      isActive: employee.isActive
    });
    setNotice('');
    setModal(true);
  }

  function change(key, value) {
    setForm(old => ({ ...old, [key]: value }));
  }

  async function saveEmployee(event) {
    event.preventDefault();
    setSaving(true);
    setNotice('');

    try {
      await api(
        editing ? `/employees/${editing}` : '/employees',
        {
          method: editing ? 'PUT' : 'POST',
          body: JSON.stringify(form)
        }
      );

      setModal(false);
      setNotice(
        editing
          ? 'Employee updated successfully.'
          : 'Employee added successfully.'
      );

      setPage(1);
      await loadEmployees();
      await loadStats();
    } catch (e) {
      setNotice(e.message);
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(employee) {
    try {
      await api(`/employees/${employee._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          isActive: !employee.isActive
        })
      });

      setNotice(
        `${employee.name} is now ${
          employee.isActive ? 'inactive' : 'active'
        }.`
      );

      await loadEmployees();
      await loadStats();
    } catch (e) {
      setNotice(e.message);
    }
  }

  async function deleteEmployee(employee) {
    if (
      !window.confirm(
        `Delete ${employee.name}? This action cannot be undone.`
      )
    ) return;

    try {
      await api(`/employees/${employee._id}`, {
        method: 'DELETE'
      });

      setNotice('Employee deleted successfully.');

      if (employees.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await loadEmployees();
      }

      await loadStats();
    } catch (e) {
      setNotice(e.message);
    }
  }

  const first = stats.total === 0 ? 0 : (page - 1) * 8 + 1;
  const last = Math.min(page * 8, stats.total);

  // Admin Login Page
  if (!isLoggedIn) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        background: '#f1f5f9',
        padding: '20px'
      }}>
        <form onSubmit={handleLogin} style={{
          background: '#fff',
          padding: '35px',
          borderRadius: '12px',
          width: '100%',
          maxWidth: '360px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
        }}>
          <div style={{
            textAlign: 'center',
            marginBottom: '25px'
          }}>
            <div style={{
              background: '#eef2ff',
              color: '#4f46e5',
              width: '55px',
              height: '55px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 15px'
            }}>
              <Building2 size={28} />
            </div>

            <h2 style={{ margin: '0 0 8px' }}>Admin Login</h2>
            <p style={{ color: '#64748b', margin: 0 }}>
              Welcome to PeopleDesk
            </p>
          </div>

          <label style={{ display: 'block', marginBottom: '8px' }}>
            Email Address
          </label>
          <input
            type="email"
            placeholder="Enter admin email"
            value={loginEmail}
            onChange={e => setLoginEmail(e.target.value)}
            required
            style={{
              width: '100%',
              padding: '12px',
              marginBottom: '18px',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              boxSizing: 'border-box'
            }}
          />

          <label style={{ display: 'block', marginBottom: '8px' }}>
            Password
          </label>
          <input
            type="password"
            placeholder="Enter password"
            value={loginPassword}
            onChange={e => setLoginPassword(e.target.value)}
            required
            style={{
              width: '100%',
              padding: '12px',
              marginBottom: '15px',
              border: '1px solid #cbd5e1',
              borderRadius: '6px',
              boxSizing: 'border-box'
            }}
          />

          {loginError && (
            <p style={{ color: '#dc2626', fontSize: '14px' }}>
              {loginError}
            </p>
          )}

          <button type="submit" style={{
            width: '100%',
            padding: '13px',
            background: '#4f46e5',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            fontWeight: '600',
            cursor: 'pointer'
          }}>
            Login
          </button>

          <p style={{
            textAlign: 'center',
            color: '#94a3b8',
            fontSize: '12px',
            marginTop: '20px'
          }}>
            PeopleDesk Employee Management
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Building2 size={21} />
          </div>
          <span>people<span className="brand-light">desk</span></span>
        </div>

        <div className="workspace-label">WORKSPACE</div>

        <nav>
          <a className="nav-item active" href="#directory">
            <LayoutDashboard size={18} />
            Employee Directory
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">?</div>
            <div>
              <b>Need a hand?</b>
              <span>Manage your team with ease.</span>
            </div>
          </div>

          <div className="profile">
            <div className="profile-avatar">CP</div>
            <div className="profile-info">
              <b>Admin User</b>
              <span>Administrator</span>
            </div>
            <MoreHorizontal size={19} />
          </div>
        </div>
      </aside>

      <main className="main-content" id="directory">
        <header className="topbar">
          <div className="breadcrumb">
            Workspace <span>/</span> <b>Employee Directory</b>
          </div>

          <div className="top-actions">
            <span className="online-dot"></span>
            <span>Workspace active</span>
            <div className="top-avatar">AD</div>
            <button
              className="secondary-btn"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </header>

        <section className="page-heading">
          <div>
            <div className="eyebrow">PEOPLE & ORGANIZATION</div>
            <h1>Employee Directory</h1>
            <p>Manage your people, teams and employee information.</p>
          </div>

          <button className="primary-btn" onClick={openAdd}>
            <Plus size={18} /> Add employee
          </button>
        </section>

        {notice && (
          <div className="notice">
            <span>{notice}</span>
            <button onClick={() => setNotice('')} aria-label="Dismiss">
              <X size={16} />
            </button>
          </div>
        )}

        <section className="stats-grid">
          <StatCard
            icon={<Users size={20} />}
            label="Total employees"
            value={stats.total}
            note="Across your organization"
            tone="purple"
          />
          <StatCard
            icon={<UserCheck size={20} />}
            label="Active employees"
            value={stats.active}
            note="Currently active"
            tone="green"
          />
          <StatCard
            icon={<UserX size={20} />}
            label="Inactive employees"
            value={stats.inactive}
            note="Not currently active"
            tone="orange"
          />
        </section>

        <section className="directory-card">
          <div className="directory-head">
            <div>
              <h2>All employees</h2>
              <p>View and manage your team members</p>
            </div>
            <div className="employee-count">
              <span className="count-dot"></span>
              {stats.total} employees
            </div>
          </div>

          <div className="toolbar">
            <div className="search-box">
              <Search size={17} />
              <input
                value={search}
                onChange={e => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name or email..."
              />
            </div>

            <select
              value={department}
              onChange={e => {
                setDepartment(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All departments</option>
              {departments.map(d => (
                <option key={d._id} value={d._id}>{d.name}</option>
              ))}
            </select>

            <select
              value={status}
              onChange={e => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

            <button
              className="icon-btn refresh-btn"
              onClick={() => {
                loadEmployees();
                loadStats();
              }}
              title="Refresh"
            >
              <RefreshCw size={17} />
            </button>
          </div>

          {error && (
            <div className="error-box">
              {error}
              <button onClick={() => {
                loadDepartments();
                loadEmployees();
              }}>
                Try again
              </button>
            </div>
          )}

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>EMPLOYEE</th>
                  <th>JOB TITLE</th>
                  <th>DEPARTMENT</th>
                  <th>JOINING DATE</th>
                  <th>STATUS</th>
                  <th className="action-heading">ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="table-message">
                      Loading employees...
                    </td>
                  </tr>
                ) : employees.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="table-message">
                      <div className="empty-icon">
                        <Users size={22} />
                      </div>
                      <b>No employees found</b>
                      <span>
                        Try changing your search or add a new employee.
                      </span>
                    </td>
                  </tr>
                ) : (
                  employees.map((employee, index) => (
                    <tr key={employee._id}>
                      <td>
                        <div className="person-cell">
                          <div className={`person-avatar avatar-${index % 5}`}>
                            {initials(employee.name)}
                          </div>
                          <div>
                            <b>{employee.name}</b>
                            <span>{employee.email}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="job-title">
                          {employee.jobTitle}
                        </span>
                      </td>

                      <td>
                        <span className="department-pill">
                          {employee.department?.name || '—'}
                        </span>
                      </td>

                      <td className="date-cell">
                        {dateLabel(employee.joiningDate)}
                      </td>

                      <td>
                        <span className={`status-pill ${
                          employee.isActive
                            ? 'status-active'
                            : 'status-inactive'
                        }`}>
                          <i></i>
                          {employee.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td>
                        <div className="row-actions">
                          <button
                            className="icon-btn"
                            title="View"
                            onClick={() => setViewing(employee)}
                          >
                            <Eye size={16} />
                          </button>

                          <button
                            className="icon-btn"
                            title="Edit"
                            onClick={() => openEdit(employee)}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            className="icon-btn danger-hover"
                            title="Delete"
                            onClick={() => deleteEmployee(employee)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="table-footer">
            <span>
              Showing <b>{first}–{last}</b> of <b>{stats.total}</b> employees
            </span>

            <div className="pagination">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => p - 1)}
              >
                <ChevronLeft size={16} />
              </button>

              <span>
                Page <b>{page}</b> of <b>{pages}</b>
              </span>

              <button
                disabled={page >= pages}
                onClick={() => setPage(p => p + 1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </section>

        <footer className="footer">
          <span>© 2026 PeopleDesk</span>
          <span>Employee management, made simple.</span>
        </footer>
      </main>

      {modal && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setModal(false);
          }}
        >
          <form className="modal" onSubmit={saveEmployee}>
            <div className="modal-header">
              <div>
                <div className="eyebrow">
                  {editing ? 'UPDATE RECORD' : 'NEW TEAM MEMBER'}
                </div>
                <h2>{editing ? 'Edit employee' : 'Add employee'}</h2>
                <p>Enter the employee information below.</p>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setModal(false)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="form-grid">
              <label>
                Full name *
                <input
                  required
                  maxLength="80"
                  value={form.name}
                  onChange={e => change('name', e.target.value)}
                  placeholder="e.g. Aditi Sharma"
                />
              </label>

              <label>
                Email address *
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={e => change('email', e.target.value)}
                  placeholder="aditi@company.com"
                />
              </label>

              <label>
                Job title *
                <input
                  required
                  maxLength="80"
                  value={form.jobTitle}
                  onChange={e => change('jobTitle', e.target.value)}
                  placeholder="e.g. Software Engineer"
                />
              </label>

              <label>
                Department *
                <select
                  required
                  value={form.department}
                  onChange={e => change('department', e.target.value)}
                >
                  <option value="">Select department</option>
                  {departments.map(d => (
                    <option key={d._id} value={d._id}>{d.name}</option>
                  ))}
                </select>
              </label>

              <label>
                Joining date *
                <input
                  required
                  type="date"
                  value={form.joiningDate}
                  onChange={e => change('joiningDate', e.target.value)}
                />
              </label>

              <label>
                Employment status
                <select
                  value={String(form.isActive)}
                  onChange={e => change(
                    'isActive',
                    e.target.value === 'true'
                  )}
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
              </label>
            </div>

            {notice && <div className="form-notice">{notice}</div>}

            <div className="modal-actions">
              <button
                type="button"
                className="secondary-btn"
                onClick={() => setModal(false)}
              >
                Cancel
              </button>

              <button className="primary-btn" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editing
                    ? 'Save changes'
                    : 'Add employee'}
              </button>
            </div>
          </form>
        </div>
      )}

      {viewing && (
        <div
          className="modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setViewing(null);
          }}
        >
          <div className="modal detail-modal">
            <div className="modal-header">
              <div>
                <div className="eyebrow">EMPLOYEE PROFILE</div>
                <h2>Employee details</h2>
              </div>

              <button
                className="icon-btn"
                onClick={() => setViewing(null)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="detail-person">
              <div className="detail-avatar">
                {initials(viewing.name)}
              </div>

              <div>
                <h3>{viewing.name}</h3>
                <p>{viewing.jobTitle}</p>
                <span className={`status-pill ${
                  viewing.isActive
                    ? 'status-active'
                    : 'status-inactive'
                }`}>
                  <i></i>
                  {viewing.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            </div>

            <div className="detail-grid">
              <Detail
                icon={<Mail size={17} />}
                label="Email address"
                value={viewing.email}
              />
              <Detail
                icon={<BriefcaseBusiness size={17} />}
                label="Department"
                value={viewing.department?.name}
              />
              <Detail
                icon={<CalendarDays size={17} />}
                label="Joining date"
                value={dateLabel(viewing.joiningDate)}
              />
            </div>

            <div className="modal-actions">
              <button
                className="secondary-btn"
                onClick={() => {
                  setViewing(null);
                  toggleStatus(viewing);
                }}
              >
                {viewing.isActive ? 'Deactivate' : 'Activate'}
              </button>

              <button
                className="primary-btn"
                onClick={() => {
                  setViewing(null);
                  openEdit(viewing);
                }}
              >
                <Pencil size={16} /> Edit employee
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon, label, value, note, tone }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}>{icon}</div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-note">{note}</div>
    </div>
  );
}

function Detail({ icon, label, value }) {
  return (
    <div className="detail-item">
      <div className="detail-icon">{icon}</div>
      <div>
        <span>{label}</span>
        <b>{value || '—'}</b>
      </div>
    </div>
  );
}
