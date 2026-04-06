import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';

const statusConfig = {
  draft: { label: 'Draft', color: 'bg-amber-100 text-amber-800', icon: '📝' },
  submitted: { label: 'Submitted', color: 'bg-blue-100 text-blue-800', icon: '📤' },
  processing: { label: 'Processing', color: 'bg-purple-100 text-purple-800', icon: '⏳' },
  approved: { label: 'Approved', color: 'bg-green-100 text-green-800', icon: '✅' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800', icon: '❌' },
};

export default function AdminPanel() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeView, setActiveView] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [applications, setApplications] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedApp, setSelectedApp] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [statusUpdateLoading, setStatusUpdateLoading] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [remarks, setRemarks] = useState('');
  const [updateMsg, setUpdateMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    if (user?.role !== 'admin') {
      navigate('/dashboard');
      return;
    }
    fetchDashboardData();
  }, [user, navigate]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [statsRes, appsRes, usersRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/applications'),
        api.get('/admin/users')
      ]);
      setStats(statsRes.data.stats);
      setApplications(appsRes.data.applications);
      setUsers(usersRes.data.users);
    } catch (err) {
      console.error('Failed to fetch admin data:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchApplications = async () => {
    try {
      const params = {};
      if (filterStatus !== 'all') params.status = filterStatus;
      if (searchQuery) params.search = searchQuery;
      const res = await api.get('/admin/applications', { params });
      setApplications(res.data.applications);
    } catch (err) {
      console.error('Failed to fetch applications:', err);
    }
  };

  useEffect(() => {
    if (!loading) {
      fetchApplications();
    }
  }, [filterStatus, searchQuery]);

  const openDetail = async (appId) => {
    setDetailLoading(true);
    setUpdateMsg({ type: '', text: '' });
    try {
      const res = await api.get(`/admin/applications/${appId}`);
      setSelectedApp(res.data);
      setNewStatus('');
      setRemarks('');
    } catch (err) {
      console.error('Failed to fetch app detail:', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!newStatus || !selectedApp) return;
    setStatusUpdateLoading(true);
    setUpdateMsg({ type: '', text: '' });
    try {
      await api.put(`/admin/applications/${selectedApp.application._id}/status`, {
        status: newStatus,
        remarks
      });
      setUpdateMsg({ type: 'success', text: `Status updated to ${newStatus}!` });
      // Refresh
      await openDetail(selectedApp.application._id);
      fetchApplications();
      fetchDashboardData();
    } catch (err) {
      setUpdateMsg({ type: 'error', text: err.response?.data?.error || 'Failed to update status.' });
    } finally {
      setStatusUpdateLoading(false);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center bg-surfacealt">
        <svg className="animate-spin h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-64px)] bg-surfacealt">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 animate-fade-in-up">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-content flex items-center gap-2">
              <svg className="w-8 h-8 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
              Admin Panel
            </h1>
            <p className="text-subcontent mt-1">Manage applications and users</p>
          </div>

          {/* View Switcher */}
          <div className="flex bg-white rounded-xl border border-bdcolor p-1 gap-1">
            {[
              { key: 'dashboard', label: 'Overview', icon: '📊' },
              { key: 'applications', label: 'Applications', icon: '📋' },
              { key: 'users', label: 'Users', icon: '👥' },
            ].map(v => (
              <button
                key={v.key}
                onClick={() => { setActiveView(v.key); setSelectedApp(null); }}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                  activeView === v.key
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-subcontent hover:text-content hover:bg-gray-50'
                }`}
              >
                <span className="hidden sm:inline mr-1">{v.icon}</span> {v.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dashboard View */}
        {activeView === 'dashboard' && stats && (
          <div className="animate-fade-in-up">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
              {[
                { label: 'Total Applications', value: stats.totalApplications, icon: '📋', bg: 'bg-blue-50', text: 'text-blue-700' },
                { label: 'Submitted', value: stats.byStatus?.submitted || 0, icon: '📤', bg: 'bg-indigo-50', text: 'text-indigo-700' },
                { label: 'Processing', value: stats.byStatus?.processing || 0, icon: '⏳', bg: 'bg-purple-50', text: 'text-purple-700' },
                { label: 'Approved', value: stats.byStatus?.approved || 0, icon: '✅', bg: 'bg-green-50', text: 'text-green-700' },
                { label: 'Total Users', value: stats.totalUsers, icon: '👥', bg: 'bg-amber-50', text: 'text-amber-700' },
              ].map(s => (
                <div key={s.label} className={`${s.bg} rounded-xl p-5 border border-bdcolor`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl">{s.icon}</span>
                    {s.label === 'Total Applications' && (
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                        +{stats.recentApplications} this week
                      </span>
                    )}
                  </div>
                  <div className={`text-3xl font-bold ${s.text}`}>{s.value}</div>
                  <div className="text-sm text-subcontent mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Recent Applications Quick View */}
            <div className="bg-white rounded-xl border border-bdcolor p-6">
              <h3 className="text-lg font-semibold text-content mb-4">Recent Applications</h3>
              <div className="space-y-3">
                {applications.slice(0, 5).map(app => {
                  const s = statusConfig[app.status] || statusConfig.draft;
                  return (
                    <div key={app._id} className="flex items-center justify-between p-3 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <span>{s.icon}</span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-content truncate">
                            {app.personalInfo?.firstName ? `${app.personalInfo.firstName} ${app.personalInfo.lastName}` : app.userId?.name || 'N/A'}
                          </p>
                          <p className="text-xs text-muted font-mono">{app.applicationId}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${s.color}`}>{s.label}</span>
                        <button
                          onClick={() => { setActiveView('applications'); openDetail(app._id); }}
                          className="text-xs text-primary-600 hover:underline cursor-pointer"
                        >
                          View
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Applications View */}
        {activeView === 'applications' && (
          <div className="animate-fade-in-up">
            {!selectedApp ? (
              <>
                {/* Filters */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                  <div className="relative flex-1">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by ID or name..."
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-bdcolor bg-white text-content placeholder-muted focus:border-primary-500 focus:ring-2 focus:ring-primary-100 outline-none transition-all"
                    />
                  </div>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="px-4 py-2.5 rounded-xl border border-bdcolor bg-white text-content focus:border-primary-500 outline-none cursor-pointer"
                  >
                    <option value="all">All Statuses</option>
                    <option value="draft">Draft</option>
                    <option value="submitted">Submitted</option>
                    <option value="processing">Processing</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                {/* Applications Table */}
                <div className="bg-white rounded-xl border border-bdcolor overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-bdcolor bg-gray-50">
                          <th className="text-left px-4 py-3 font-semibold text-subcontent">Application ID</th>
                          <th className="text-left px-4 py-3 font-semibold text-subcontent">Applicant</th>
                          <th className="text-left px-4 py-3 font-semibold text-subcontent">Type</th>
                          <th className="text-left px-4 py-3 font-semibold text-subcontent">Status</th>
                          <th className="text-left px-4 py-3 font-semibold text-subcontent">Date</th>
                          <th className="text-right px-4 py-3 font-semibold text-subcontent">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {applications.map(app => {
                          const s = statusConfig[app.status] || statusConfig.draft;
                          return (
                            <tr key={app._id} className="border-b border-bdcolor last:border-0 hover:bg-gray-50 transition-colors">
                              <td className="px-4 py-3">
                                <code className="text-xs font-mono bg-gray-100 px-1.5 py-0.5 rounded">{app.applicationId}</code>
                              </td>
                              <td className="px-4 py-3">
                                <div>
                                  <p className="font-medium text-content">
                                    {app.personalInfo?.firstName ? `${app.personalInfo.firstName} ${app.personalInfo.lastName}` : app.userId?.name || '—'}
                                  </p>
                                  <p className="text-xs text-muted">{app.userId?.email}</p>
                                </div>
                              </td>
                              <td className="px-4 py-3 text-subcontent capitalize">
                                {app.applicationType} · {app.serviceType}
                              </td>
                              <td className="px-4 py-3">
                                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${s.color}`}>{s.label}</span>
                              </td>
                              <td className="px-4 py-3 text-subcontent text-xs">{formatDate(app.updatedAt)}</td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  onClick={() => openDetail(app._id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-primary-600 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors cursor-pointer"
                                >
                                  Review
                                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                  </svg>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                        {applications.length === 0 && (
                          <tr>
                            <td colSpan={6} className="px-4 py-12 text-center text-subcontent">
                              No applications found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            ) : (
              /* Application Detail View */
              <div>
                <button
                  onClick={() => setSelectedApp(null)}
                  className="flex items-center gap-2 text-sm text-subcontent hover:text-content mb-6 cursor-pointer"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                  Back to Applications
                </button>

                {detailLoading ? (
                  <div className="flex justify-center py-12">
                    <svg className="animate-spin h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  </div>
                ) : selectedApp?.application ? (
                  <div className="grid lg:grid-cols-3 gap-6">
                    {/* Left Column — Details */}
                    <div className="lg:col-span-2 space-y-6">
                      {/* App Info Card */}
                      <div className="bg-white rounded-xl border border-bdcolor p-6">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="text-lg font-semibold text-content">Application Details</h3>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${(statusConfig[selectedApp.application.status] || statusConfig.draft).color}`}>
                            {(statusConfig[selectedApp.application.status] || statusConfig.draft).label}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <InfoField label="Application ID" value={selectedApp.application.applicationId} mono />
                          <InfoField label="Type" value={`${selectedApp.application.applicationType} · ${selectedApp.application.serviceType}`} />
                          <InfoField label="Full Name" value={`${selectedApp.application.personalInfo?.firstName || ''} ${selectedApp.application.personalInfo?.lastName || ''}`} />
                          <InfoField label="Date of Birth" value={selectedApp.application.personalInfo?.dateOfBirth} />
                          <InfoField label="Gender" value={selectedApp.application.personalInfo?.gender} />
                          <InfoField label="Phone" value={selectedApp.application.personalInfo?.phone} />
                          <InfoField label="Email" value={selectedApp.application.personalInfo?.email} />
                          <InfoField label="Place of Birth" value={selectedApp.application.personalInfo?.placeOfBirth} />
                        </div>
                      </div>

                      {/* Address Info */}
                      <div className="bg-white rounded-xl border border-bdcolor p-6">
                        <h3 className="text-lg font-semibold text-content mb-4">Address Information</h3>
                        <div className="grid md:grid-cols-2 gap-6">
                          <div>
                            <p className="text-xs text-muted uppercase tracking-wider mb-2">Present Address</p>
                            <p className="text-sm text-content">
                              {selectedApp.application.addressInfo?.presentAddress?.line1 || '—'}<br />
                              {selectedApp.application.addressInfo?.presentAddress?.line2 && <>{selectedApp.application.addressInfo.presentAddress.line2}<br /></>}
                              {selectedApp.application.addressInfo?.presentAddress?.city}, {selectedApp.application.addressInfo?.presentAddress?.state} - {selectedApp.application.addressInfo?.presentAddress?.pincode}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted uppercase tracking-wider mb-2">Permanent Address</p>
                            <p className="text-sm text-content">
                              {selectedApp.application.addressInfo?.sameAsPresent ? (
                                <span className="text-muted italic">Same as present address</span>
                              ) : (
                                <>
                                  {selectedApp.application.addressInfo?.permanentAddress?.line1 || '—'}<br />
                                  {selectedApp.application.addressInfo?.permanentAddress?.line2 && <>{selectedApp.application.addressInfo.permanentAddress.line2}<br /></>}
                                  {selectedApp.application.addressInfo?.permanentAddress?.city}, {selectedApp.application.addressInfo?.permanentAddress?.state} - {selectedApp.application.addressInfo?.permanentAddress?.pincode}
                                </>
                              )}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Family Info */}
                      <div className="bg-white rounded-xl border border-bdcolor p-6">
                        <h3 className="text-lg font-semibold text-content mb-4">Family Information</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <InfoField label="Father's Name" value={selectedApp.application.familyInfo?.fatherName} />
                          <InfoField label="Mother's Name" value={selectedApp.application.familyInfo?.motherName} />
                          <InfoField label="Spouse's Name" value={selectedApp.application.familyInfo?.spouseName} />
                          <InfoField label="Emergency Contact" value={`${selectedApp.application.familyInfo?.emergencyContactName || '—'} (${selectedApp.application.familyInfo?.emergencyContactRelation || '—'})`} />
                        </div>
                      </div>

                      {/* Status Timeline */}
                      {selectedApp.application.statusHistory?.length > 0 && (
                        <div className="bg-white rounded-xl border border-bdcolor p-6">
                          <h3 className="text-lg font-semibold text-content mb-4">Status Timeline</h3>
                          <div className="space-y-0">
                            {selectedApp.application.statusHistory.map((entry, i) => {
                              const isLast = i === selectedApp.application.statusHistory.length - 1;
                              const s = statusConfig[entry.status] || statusConfig.draft;
                              return (
                                <div key={i} className="relative pl-10 pb-6">
                                  {!isLast && <div className="timeline-connector" />}
                                  <div className={`absolute left-0 top-0 w-10 h-10 rounded-full flex items-center justify-center text-lg ${isLast ? 'bg-primary-100 ring-4 ring-primary-50' : 'bg-gray-100'}`}>
                                    {s.icon}
                                  </div>
                                  <div>
                                    <p className="text-sm font-semibold text-content">{s.label}</p>
                                    <p className="text-xs text-muted">{formatDate(entry.timestamp)}</p>
                                    {entry.remarks && <p className="text-xs text-subcontent mt-1">{entry.remarks}</p>}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Right Column — Actions */}
                    <div className="space-y-6">
                      {/* Account Info */}
                      <div className="bg-white rounded-xl border border-bdcolor p-6">
                        <h3 className="text-sm font-semibold text-content mb-3">Applicant Account</h3>
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-accent-500 flex items-center justify-center text-white text-sm font-bold">
                            {selectedApp.application.userId?.name?.charAt(0)?.toUpperCase() || 'U'}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-content">{selectedApp.application.userId?.name}</p>
                            <p className="text-xs text-muted">{selectedApp.application.userId?.email}</p>
                          </div>
                        </div>
                      </div>

                      {/* Documents */}
                      <div className="bg-white rounded-xl border border-bdcolor p-6">
                        <h3 className="text-sm font-semibold text-content mb-3">Documents ({selectedApp.documents?.length || 0})</h3>
                        {selectedApp.documents?.length > 0 ? (
                          <div className="space-y-2">
                            {selectedApp.documents.map(doc => (
                              <div key={doc._id} className="flex items-center gap-2 p-2 rounded-lg bg-gray-50 text-xs">
                                <svg className="w-4 h-4 text-primary-500 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                </svg>
                                <span className="text-content truncate">{doc.documentType || doc.originalName}</span>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-muted">No documents uploaded</p>
                        )}
                      </div>

                      {/* Appointment */}
                      {selectedApp.appointment && (
                        <div className="bg-white rounded-xl border border-bdcolor p-6">
                          <h3 className="text-sm font-semibold text-content mb-3">📅 Appointment</h3>
                          <div className="text-xs text-subcontent space-y-1">
                            <p>Date: <span className="font-medium text-content">{new Date(selectedApp.appointment.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span></p>
                            <p>Time: <span className="font-medium text-content">{selectedApp.appointment.timeSlot}</span></p>
                            <p>Center: <span className="font-medium text-content">{selectedApp.appointment.center}</span></p>
                          </div>
                        </div>
                      )}

                      {/* Status Update */}
                      {selectedApp.application.status !== 'draft' && (
                        <div className="bg-white rounded-xl border border-bdcolor p-6">
                          <h3 className="text-sm font-semibold text-content mb-3">Update Status</h3>
                          
                          {updateMsg.text && (
                            <div className={`p-2 rounded-lg text-xs font-medium mb-3 ${
                              updateMsg.type === 'success'
                                ? 'bg-green-50 text-green-700 border border-green-200'
                                : 'bg-red-50 text-red-700 border border-red-200'
                            }`}>
                              {updateMsg.text}
                            </div>
                          )}

                          <select
                            value={newStatus}
                            onChange={(e) => setNewStatus(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-bdcolor bg-white text-sm text-content focus:border-primary-500 outline-none mb-3 cursor-pointer"
                          >
                            <option value="">Select new status...</option>
                            <option value="processing">⏳ Processing</option>
                            <option value="approved">✅ Approved</option>
                            <option value="rejected">❌ Rejected</option>
                          </select>

                          <textarea
                            value={remarks}
                            onChange={(e) => setRemarks(e.target.value)}
                            placeholder="Add remarks (optional)..."
                            className="w-full px-3 py-2 rounded-lg border border-bdcolor bg-white text-sm text-content placeholder-muted focus:border-primary-500 outline-none resize-none mb-3"
                            rows={3}
                          />

                          <button
                            onClick={handleStatusUpdate}
                            disabled={!newStatus || statusUpdateLoading}
                            className="w-full py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-primary-700 rounded-lg hover:from-primary-700 hover:to-primary-800 transition-all disabled:opacity-50 cursor-pointer"
                          >
                            {statusUpdateLoading ? 'Updating...' : 'Update Status'}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ) : null}
              </div>
            )}
          </div>
        )}

        {/* Users View */}
        {activeView === 'users' && (
          <div className="animate-fade-in-up">
            <div className="bg-white rounded-xl border border-bdcolor overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-bdcolor bg-gray-50">
                      <th className="text-left px-4 py-3 font-semibold text-subcontent">User</th>
                      <th className="text-left px-4 py-3 font-semibold text-subcontent">Email</th>
                      <th className="text-left px-4 py-3 font-semibold text-subcontent">Role</th>
                      <th className="text-left px-4 py-3 font-semibold text-subcontent">Applications</th>
                      <th className="text-left px-4 py-3 font-semibold text-subcontent">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => (
                      <tr key={u._id} className="border-b border-bdcolor last:border-0 hover:bg-gray-50 transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-accent-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                              {u.name?.charAt(0)?.toUpperCase() || 'U'}
                            </div>
                            <span className="font-medium text-content">{u.name}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-subcontent">{u.email}</td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            u.role === 'admin' ? 'bg-purple-100 text-purple-800' : 'bg-gray-100 text-gray-700'
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-content font-semibold">{u.applicationCount}</span>
                        </td>
                        <td className="px-4 py-3 text-subcontent text-xs">{formatDate(u.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function InfoField({ label, value, mono }) {
  return (
    <div className="p-3 rounded-lg bg-gray-50">
      <p className="text-xs text-muted mb-0.5">{label}</p>
      <p className={`text-sm font-medium text-content ${mono ? 'font-mono text-xs' : ''} capitalize`}>
        {value || '—'}
      </p>
    </div>
  );
}
