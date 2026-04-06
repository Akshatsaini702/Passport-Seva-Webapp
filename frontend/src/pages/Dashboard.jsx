import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

const statusConfig = {
  draft: { label: 'Draft', color: 'bg-amber-100 text-amber-800', icon: '📝' },
  submitted: { label: 'Submitted', color: 'bg-blue-100 text-blue-800', icon: '📤' },
  processing: { label: 'Processing', color: 'bg-purple-100 text-purple-800', icon: '⏳' },
  approved: { label: 'Approved', color: 'bg-green-100 text-green-800', icon: '✅' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800', icon: '❌' },
};

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const res = await api.get('/applications');
      setApplications(res.data.applications);
    } catch (err) {
      console.error('Failed to fetch applications:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleNewApplication = async () => {
    try {
      const res = await api.post('/applications', { applicationType: 'fresh', serviceType: 'normal' });
      navigate(`/apply/${res.data.application._id}`);
    } catch (err) {
      console.error('Failed to create application:', err);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric'
    });
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-surfacealt">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8 animate-fade-in-up">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-content">
              Welcome, {user?.name?.split(' ')[0]} 👋
            </h1>
            <p className="text-subcontent mt-1">Manage your passport applications</p>
          </div>
          <button
            onClick={handleNewApplication}
            className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-primary-700 rounded-xl hover:from-primary-700 hover:to-primary-800 transition-all shadow-md hover:shadow-lg hover:-translate-y-0.5 cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            New Application
          </button>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8 animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
          {[
            { label: 'Total', value: applications.length, icon: '📋', bg: 'bg-blue-50' },
            { label: 'Drafts', value: applications.filter(a => a.status === 'draft').length, icon: '📝', bg: 'bg-amber-50' },
            { label: 'Submitted', value: applications.filter(a => a.status === 'submitted').length, icon: '📤', bg: 'bg-indigo-50' },
            { label: 'Approved', value: applications.filter(a => a.status === 'approved').length, icon: '✅', bg: 'bg-green-50' },
          ].map(stat => (
            <div key={stat.label} className={`${stat.bg} rounded-xl p-4 border border-bdcolor`}>
              <div className="text-2xl mb-1">{stat.icon}</div>
              <div className="text-2xl font-bold text-content">{stat.value}</div>
              <div className="text-sm text-subcontent">{stat.label}</div>
            </div>
          ))}
        </div>

        {/* Applications List */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <svg className="animate-spin h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        ) : applications.length === 0 ? (
          <div className="text-center py-20 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            <div className="w-20 h-20 mx-auto mb-4 bg-primary-50 rounded-full flex items-center justify-center text-4xl">
              📄
            </div>
            <h3 className="text-xl font-semibold text-content mb-2">No applications yet</h3>
            <p className="text-subcontent mb-6 max-w-sm mx-auto">Start your passport application journey. It only takes a few minutes.</p>
            <button
              onClick={handleNewApplication}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-primary-700 rounded-xl hover:from-primary-700 hover:to-primary-800 transition-all cursor-pointer"
            >
              Start My First Application
            </button>
          </div>
        ) : (
          <div className="space-y-4 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            {applications.map((app) => {
              const status = statusConfig[app.status] || statusConfig.draft;
              return (
                <div
                  key={app._id}
                  className="bg-white rounded-xl border border-bdcolor p-5 hover:shadow-lg hover:border-primary-200 transition-all group"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <span className="text-xl">{status.icon}</span>
                        <h3 className="text-lg font-semibold text-content truncate">
                          {app.applicationType === 'fresh' ? 'Fresh Passport' : 'Passport Reissue'} — {app.serviceType === 'tatkal' ? 'Tatkal' : 'Normal'}
                        </h3>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-subcontent">
                        <span>ID: <code className="font-mono text-xs bg-gray-100 px-1.5 py-0.5 rounded">{app.applicationId}</code></span>
                        <span>Created: {formatDate(app.createdAt)}</span>
                        {app.status === 'draft' && (
                          <span>Step {app.currentStep} of 5</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${status.color}`}>
                        {status.label}
                      </span>
                      {app.status === 'draft' ? (
                        <Link
                          to={`/apply/${app._id}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-primary-700 bg-primary-50 rounded-lg hover:bg-primary-100 transition-colors"
                        >
                          Continue
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                          </svg>
                        </Link>
                      ) : (
                        <Link
                          to={`/confirmation/${app._id}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-subcontent bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                        >
                          View
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
