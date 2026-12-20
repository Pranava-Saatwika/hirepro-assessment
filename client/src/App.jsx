import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownWideNarrow,
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Clock3,
  Command,
  Ellipsis,
  Filter,
  LayoutDashboard,
  Plus,
  Search,
  Settings2,
  Sparkles,
  UsersRound,
  X,
} from 'lucide-react';

const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const STATUSES = ['Applied', 'Screening', 'Interview', 'Offer', 'Hired'];
const STATUS_CLASS = {
  Applied: 'applied',
  Screening: 'screening',
  Interview: 'interview',
  Offer: 'offer',
  Hired: 'hired',
};
const ROLE_COLORS = ['#e9e5ff', '#dbf5ec', '#ffe7db', '#e0efff', '#fce6ef'];
const initials = (name = '') => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
const dateLabel = (value) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(value));
const todayLabel = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date()).toUpperCase();

async function request(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.message || 'The request could not be completed.');
  return payload;
}

function App() {
  const [candidates, setCandidates] = useState([]);
  const [stats, setStats] = useState({ total: 0, active: 0, interviewing: 0, offers: 0, hired: 0, byStatus: {} });
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('All candidates');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [sortNewest, setSortNewest] = useState(true);
  const [filterOpen, setFilterOpen] = useState(false);

  const filterStatus = tab === 'All candidates' ? '' : tab;

  async function loadData(search = query, status = filterStatus, role = roleFilter) {
    setLoading(true);
    setApiError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('q', search.trim());
      if (status) params.set('status', status);
      if (role) params.set('role', role);
      const [candidatePayload, statsPayload] = await Promise.all([
        request(`/candidates?${params.toString()}`),
        request('/stats'),
      ]);
      setCandidates(candidatePayload.candidates);
      setStats(statsPayload);
    } catch (error) {
      setApiError(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => loadData(), query ? 250 : 0);
    return () => window.clearTimeout(timer);
  }, [query, tab, roleFilter]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const orderedCandidates = useMemo(() => {
    return [...candidates].sort((a, b) => sortNewest
      ? new Date(b.appliedAt) - new Date(a.appliedAt)
      : new Date(a.appliedAt) - new Date(b.appliedAt));
  }, [candidates, sortNewest]);

  async function addCandidate(formData) {
    try {
      await request('/candidates', { method: 'POST', body: JSON.stringify(formData) });
      setModalOpen(false);
      setTab('All candidates');
      setRoleFilter('');
      setQuery('');
      await loadData('', '', '');
      setToast('Candidate added to your pipeline');
    } catch (error) {
      throw error;
    }
  }

  async function updateStatus(id, status) {
    try {
      await request(`/candidates/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      await loadData();
      setToast(`Moved candidate to ${status}`);
    } catch (error) {
      setToast(error.message);
    }
  }

  async function removeCandidate(candidate) {
    if (!window.confirm(`Remove ${candidate.name} from your pipeline?`)) return;
    try {
      await request(`/candidates/${candidate._id}`, { method: 'DELETE' });
      await loadData();
      setToast('Candidate removed');
    } catch (error) {
      setToast(error.message);
    }
  }

  async function exportCandidates() {
    try {
      const { candidates: allCandidates } = await request('/candidates');
      const columns = ['Name', 'Email', 'Role', 'Stage', 'Experience (years)', 'Location', 'Applied on'];
      const rows = allCandidates.map((candidate) => [candidate.name, candidate.email, candidate.role, candidate.status, candidate.experience, candidate.location, candidate.appliedAt]);
      const csvValue = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
      const csv = [columns, ...rows].map((row) => row.map(csvValue).join(',')).join('\n');
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = 'hirepro-candidates.csv';
      link.click();
      URL.revokeObjectURL(url);
      setToast(`Exported ${allCandidates.length} candidates`);
    } catch (error) {
      setToast(error.message);
    }
  }

  const tabs = [
    ['All candidates', stats.total || 0],
    ['Applied', stats.byStatus?.Applied || 0],
    ['Screening', stats.byStatus?.Screening || 0],
    ['Interview', stats.byStatus?.Interview || 0],
    ['Offer', stats.byStatus?.Offer || 0],
    ['Hired', stats.byStatus?.Hired || 0],
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#top" aria-label="HirePro home">
          <span className="brand-mark"><Sparkles size={19} strokeWidth={2.3} /></span>
          <span>hire<span>pro</span></span>
        </a>
        <div className="workspace-switcher">
          <div className="workspace-avatar">N</div>
          <div className="workspace-copy"><strong>Northstar Studio</strong><small>Free workspace</small></div>
          <ChevronDown size={15} />
        </div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="primary-nav" aria-label="Main navigation">
          <button className="nav-item" type="button" aria-label="Overview" onClick={() => { setTab('All candidates'); setRoleFilter(''); document.querySelector('.stats-grid')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}><LayoutDashboard size={17} /><span>Overview</span></button>
          <button className="nav-item nav-active" type="button" aria-label="Candidates" onClick={() => { setTab('All candidates'); setRoleFilter(''); }}><UsersRound size={17} /><span>Candidates</span><span className="nav-count">{stats.total}</span></button>
          <button className="nav-item" type="button" aria-label="Open roles" onClick={() => { setTab('All candidates'); setRoleFilter(''); setToast('Showing candidates across all open roles'); }}><BriefcaseBusiness size={17} /><span>Open roles</span><span className="nav-count">4</span></button>
          <button className="nav-item" type="button" aria-label="Interviews" onClick={() => { setTab('Interview'); setRoleFilter(''); }}><CalendarDays size={17} /><span>Interviews</span><span className="nav-dot" /></button>
        </nav>
        <div className="nav-label roles-label">YOUR OPEN ROLES <button type="button" aria-label="Add a role"><Plus size={15} /></button></div>
        <div className="role-nav">
          <button aria-label="Filter candidates for Product Designer" aria-pressed={roleFilter === 'Product Designer'} className={roleFilter === 'Product Designer' ? 'role-selected' : ''} type="button" onClick={() => setRoleFilter((current) => current === 'Product Designer' ? '' : 'Product Designer')}><span className="role-bullet purple" />Product Designer<span>12</span></button>
          <button aria-label="Filter candidates for Frontend Engineer" aria-pressed={roleFilter === 'Frontend Engineer'} className={roleFilter === 'Frontend Engineer' ? 'role-selected' : ''} type="button" onClick={() => setRoleFilter((current) => current === 'Frontend Engineer' ? '' : 'Frontend Engineer')}><span className="role-bullet green" />Frontend Engineer<span>8</span></button>
          <button aria-label="Filter candidates for Backend Engineer" aria-pressed={roleFilter === 'Backend Engineer'} className={roleFilter === 'Backend Engineer' ? 'role-selected' : ''} type="button" onClick={() => setRoleFilter((current) => current === 'Backend Engineer' ? '' : 'Backend Engineer')}><span className="role-bullet orange" />Backend Engineer<span>6</span></button>
          <button aria-label="Filter candidates for Product Manager" aria-pressed={roleFilter === 'Product Manager'} className={roleFilter === 'Product Manager' ? 'role-selected' : ''} type="button" onClick={() => setRoleFilter((current) => current === 'Product Manager' ? '' : 'Product Manager')}><span className="role-bullet blue" />Product Manager<span>9</span></button>
        </div>
        <div className="sidebar-spacer" />
        <div className="sidebar-tip">
          <span className="tip-icon"><Sparkles size={15} /></span>
          <strong>A little hiring tip</strong>
          <p>Give candidates an update within 48 hours to keep the momentum going.</p>
          <button type="button">See more tips <ArrowUpRight size={13} /></button>
        </div>
        <div className="sidebar-bottom">
          <button className="nav-item" type="button"><CircleHelp size={17} /><span>Help center</span></button>
          <button className="nav-item" type="button"><Settings2 size={17} /><span>Settings</span></button>
          <div className="profile-row">
            <div className="profile-avatar">BC</div>
            <div className="profile-copy"><strong>Bhavesh C.</strong><small>Workspace admin</small></div>
            <Ellipsis size={18} />
          </div>
        </div>
      </aside>

      <main className="main-content" id="top">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><ChevronRight size={14} /><strong>Candidates</strong></div>
          <div className="topbar-actions">
            <button className="search-shortcut" type="button" onClick={() => document.querySelector('#candidate-search')?.focus()}><Search size={15} /><span>Quick search</span><kbd><Command size={11} /> K</kbd></button>
            <button className="icon-button notification-button" aria-label="Notifications" type="button"><Bell size={17} /><i /></button>
            <button className="help-link" type="button"><CircleHelp size={16} /> Help</button>
          </div>
        </header>

        <div className="content-wrap">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> {todayLabel}</div>
              <h1>Your hiring, <em>in motion.</em></h1>
              <p className="welcome-subtitle">A clear view of your pipeline, all in one place.</p>
            </div>
            <div className="welcome-actions">
              <button className="outline-button" type="button" onClick={exportCandidates}><ArrowDownWideNarrow size={15} /> Export report</button>
              <button className="primary-button" type="button" onClick={() => setModalOpen(true)}><Plus size={17} /> Add candidate</button>
            </div>
          </section>

          {apiError && <div className="connection-banner" role="alert"><span><CircleHelp size={17} />{apiError}</span><button type="button" onClick={() => loadData()}>Try again</button></div>}

          <section className="stats-grid" aria-label="Hiring pipeline summary">
            <StatCard label="Active candidates" number={stats.active} note="Applied, screening, or interviewing" icon={<UsersRound size={17} />} color="lavender" trend="In progress" />
            <StatCard label="In interviews" number={stats.interviewing} note="Across all open roles" icon={<CalendarDays size={17} />} color="peach" trend="Now" />
            <StatCard label="Offers extended" number={stats.offers} note="Waiting on a response" icon={<Sparkles size={17} />} color="mint" trend="Pending" />
            <StatCard label="Hired candidates" number={stats.hired} note="Currently marked as hired" icon={<Check size={17} />} color="yellow" trend="All time" />
          </section>

          <section className="pipeline-panel">
            <div className="panel-heading">
              <div><h2>Candidate pipeline</h2><p>{roleFilter ? <>Showing <strong>{roleFilter}</strong> · <button className="clear-filter" type="button" onClick={() => setRoleFilter('')}>Clear filter</button></> : 'Keep every conversation moving forward.'}</p></div>
              <div className="panel-tools">
                <label className="candidate-search"><Search size={16} /><input id="candidate-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search candidates..." /><kbd>⌘ K</kbd></label>
                <button className="filter-button" type="button" aria-expanded={filterOpen} aria-controls="role-filter-menu" onClick={() => setFilterOpen((open) => !open)}><Filter size={16} /><span>Filter</span></button>
                {filterOpen && <div className="filter-popover" id="role-filter-menu"><label htmlFor="role-filter">Filter by role</label><select id="role-filter" value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}><option value="">All open roles</option><option>Product Designer</option><option>Frontend Engineer</option><option>Backend Engineer</option><option>Product Manager</option></select><button type="button" onClick={() => { setRoleFilter(''); setFilterOpen(false); }}>Clear filters</button></div>}
              </div>
            </div>

            <div className="pipeline-tabs" role="tablist" aria-label="Filter candidates by stage">
              {tabs.map(([label, count]) => <button type="button" role="tab" aria-selected={tab === label} className={tab === label ? 'tab active-tab' : 'tab'} key={label} onClick={() => setTab(label)}>{label}<span>{count}</span></button>)}
            </div>

            <div className="table-scroll">
              <table className="candidate-table">
                <thead><tr><th>Candidate</th><th>Applied for</th><th>Experience</th><th>Applied on <button className="sort-button" type="button" onClick={() => setSortNewest((value) => !value)} aria-label="Change date sort"><ChevronDown size={13} className={sortNewest ? '' : 'sort-reversed'} /></button></th><th>Stage</th><th aria-label="Actions" /></tr></thead>
                <tbody>
                  {loading ? <tr><td className="table-message" colSpan="6"><span className="spinner" /> Loading your candidates...</td></tr> : orderedCandidates.length ? orderedCandidates.map((candidate, index) => <CandidateRow key={candidate._id} candidate={candidate} index={index} onStatusChange={updateStatus} onRemove={removeCandidate} />) : <tr><td className="table-message empty-message" colSpan="6"><div className="empty-illustration"><UsersRound size={23} /></div><strong>{apiError ? 'Your pipeline is waiting to connect' : 'No candidates here yet'}</strong><span>{apiError ? 'Start the API and MongoDB, then try again.' : query ? 'Try another search or add a new candidate.' : 'Add your first candidate to get the conversation started.'}</span>{!apiError && <button className="primary-button small-button" type="button" onClick={() => setModalOpen(true)}><Plus size={15} /> Add candidate</button>}</td></tr>}
                </tbody>
              </table>
            </div>

            <footer className="table-footer"><span>Showing <strong>{candidates.length}</strong> of <strong>{stats.total}</strong> candidates</span><div className="pagination"><button type="button" aria-label="Previous page" disabled><ChevronLeft size={15} /></button><span>Page <strong>1</strong> of 1</span><button type="button" aria-label="Next page" disabled><ChevronRight size={15} /></button></div></footer>
          </section>

          <footer className="page-footer"><span>© 2026 HirePro</span><div><span><i className="online-dot" /> All systems operational</span><button type="button" onClick={() => setToast('You’re all caught up!')}>What’s new <span className="new-tag">2</span></button><span className="time-zone"><Clock3 size={13} /> Your workspace is in Pacific Time</span></div></footer>
        </div>
      </main>

      {modalOpen && <CandidateModal onClose={() => setModalOpen(false)} onSubmit={addCandidate} />}
      {toast && <div className="toast" role="status"><span className="toast-check"><Check size={14} /></span>{toast}<button type="button" aria-label="Dismiss" onClick={() => setToast('')}><X size={14} /></button></div>}
    </div>
  );
}

function StatCard({ label, number, note, icon, color, trend }) {
  return <article className="stat-card"><div className={`stat-icon ${color}`}>{icon}</div><span className="stat-trend">{trend}</span><div className="stat-number">{number}</div><div className="stat-label">{label}</div><div className="stat-note">{note}</div></article>;
}

function CandidateRow({ candidate, index, onStatusChange, onRemove }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return <tr>
    <td><div className="candidate-identity"><div className="candidate-avatar" style={{ background: ROLE_COLORS[index % ROLE_COLORS.length] }}>{initials(candidate.name)}</div><div><strong>{candidate.name}</strong><a href={`mailto:${candidate.email}`}>{candidate.email}</a></div></div></td>
    <td><span className="role-cell"><span className="role-mini-icon"><BriefcaseBusiness size={13} /></span>{candidate.role}</span></td>
    <td>{candidate.experience} {candidate.experience === 1 ? 'year' : 'years'}</td>
    <td>{dateLabel(candidate.appliedAt)}</td>
    <td><label className={`status-pill ${STATUS_CLASS[candidate.status]}`}><span />{candidate.status}<ChevronDown size={12} /><select aria-label={`Change ${candidate.name} stage`} value={candidate.status} onChange={(event) => onStatusChange(candidate._id, event.target.value)}>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label></td>
    <td className="row-actions"><button className="row-menu-button" aria-label={`Actions for ${candidate.name}`} type="button" onClick={() => setMenuOpen((value) => !value)}><Ellipsis size={18} /></button>{menuOpen && <div className="row-menu"><button type="button" onClick={() => { navigator.clipboard?.writeText(candidate.email); setMenuOpen(false); }}>Copy email</button><button className="danger-menu" type="button" onClick={() => { setMenuOpen(false); onRemove(candidate); }}>Remove candidate</button></div>}</td>
  </tr>;
}

function CandidateModal({ onClose, onSubmit }) {
  const [form, setForm] = useState({ name: '', email: '', role: 'Product Designer', experience: '2', location: '', status: 'Applied', notes: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  function update(field, value) { setForm((current) => ({ ...current, [field]: value })); }
  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSubmit({ ...form, experience: Number(form.experience), location: form.location || 'Not provided' });
    } catch (submissionError) {
      setError(submissionError.message);
    } finally {
      setSaving(false);
    }
  }
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="candidate-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-header"><div><div className="modal-overline"><span className="tiny-sparkle"><Sparkles size={13} /></span> NEW TALENT</div><h2 id="modal-title">Add a candidate</h2><p>Make space for someone great.</p></div><button type="button" className="modal-close" aria-label="Close dialog" onClick={onClose}><X size={18} /></button></div>
      <form onSubmit={submit}>
        <div className="form-grid">
          <label className="form-field span-two"><span>Full name <i>*</i></span><input autoFocus required maxLength="80" value={form.name} onChange={(event) => update('name', event.target.value)} placeholder="e.g. Alex Morgan" /></label>
          <label className="form-field span-two"><span>Email address <i>*</i></span><input required type="email" maxLength="160" value={form.email} onChange={(event) => update('email', event.target.value)} placeholder="alex@email.com" /></label>
          <label className="form-field"><span>Applying for <i>*</i></span><select value={form.role} onChange={(event) => update('role', event.target.value)}><option>Product Designer</option><option>Frontend Engineer</option><option>Backend Engineer</option><option>Product Manager</option><option>Other</option></select></label>
          <label className="form-field"><span>Experience</span><div className="input-suffix"><input type="number" min="0" max="60" value={form.experience} onChange={(event) => update('experience', event.target.value)} /><span>years</span></div></label>
          <label className="form-field"><span>Location</span><input maxLength="100" value={form.location} onChange={(event) => update('location', event.target.value)} placeholder="City or remote" /></label>
          <label className="form-field"><span>Starting stage</span><select value={form.status} onChange={(event) => update('status', event.target.value)}>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></label>
          <label className="form-field span-two"><span>Recruiter notes <small>Optional</small></span><textarea maxLength="1000" rows="3" value={form.notes} onChange={(event) => update('notes', event.target.value)} placeholder="A note for your team..." /></label>
        </div>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="modal-footer"><span><i>*</i> Required fields</span><div><button className="outline-button" type="button" onClick={onClose}>Cancel</button><button className="primary-button" type="submit" disabled={saving}>{saving ? 'Adding...' : <><Plus size={16} /> Add candidate</>}</button></div></div>
      </form>
    </section>
  </div>;
}

export default App;
