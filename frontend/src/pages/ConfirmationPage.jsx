import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../utils/api';

const timelineConfig = {
  draft: { label: 'Draft Created', color: 'bg-amber-100 text-amber-700', ring: 'ring-amber-50', icon: '📝', gradient: 'from-amber-400 to-amber-500' },
  submitted: { label: 'Application Submitted', color: 'bg-blue-100 text-blue-700', ring: 'ring-blue-50', icon: '📤', gradient: 'from-blue-400 to-blue-500' },
  processing: { label: 'Under Processing', color: 'bg-purple-100 text-purple-700', ring: 'ring-purple-50', icon: '⏳', gradient: 'from-purple-400 to-purple-500' },
  approved: { label: 'Application Approved', color: 'bg-green-100 text-green-700', ring: 'ring-green-50', icon: '✅', gradient: 'from-green-400 to-emerald-500' },
  rejected: { label: 'Application Rejected', color: 'bg-red-100 text-red-700', ring: 'ring-red-50', icon: '❌', gradient: 'from-red-400 to-red-500' },
};

const allSteps = ['draft', 'submitted', 'processing', 'approved'];

export default function ConfirmationPage() {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [appointment, setAppointment] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const [appRes, aptRes, timeRes] = await Promise.all([
        api.get(`/applications/${id}`),
        api.get(`/appointments/${id}`).catch(() => ({ data: { appointment: null } })),
        api.get(`/applications/${id}/timeline`).catch(() => ({ data: { timeline: [], currentStatus: 'draft' } }))
      ]);
      setApplication(appRes.data.application);
      setAppointment(aptRes.data.appointment);
      setTimeline(timeRes.data.timeline || []);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      const res = await api.get(`/applications/${id}/summary`);
      const blob = new Blob([JSON.stringify(res.data.summary, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `passport-application-${application.applicationId}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download failed:', err);
    }
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'long', year: 'numeric'
    });
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center">
        <svg className="animate-spin h-8 w-8 text-primary-600" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    );
  }

  if (!application) {
    return (
      <div className="min-h-[calc(100vh-64px)] flex items-center justify-center">
        <div className="text-center">
          <p className="text-subcontent mb-4">Application not found.</p>
          <Link to="/dashboard" className="text-primary-600 hover:underline">Go to Dashboard</Link>
        </div>
      </div>
    );
  }

  // Determine which steps are completed based on timeline
  const completedStatuses = timeline.map(t => t.status);
  const currentStatus = application.status;
  const isRejected = currentStatus === 'rejected';

  return (
    <div className="min-h-[calc(100vh-64px)] bg-surfacealt py-8 sm:py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {/* Success Card */}
        <div className="bg-white rounded-2xl border border-bdcolor overflow-hidden animate-fade-in-up">
          {/* Top Banner */}
          <div className={`p-8 text-center text-white bg-gradient-to-r ${
            currentStatus === 'approved' ? 'from-success to-emerald-500' :
            currentStatus === 'rejected' ? 'from-error to-red-500' :
            currentStatus === 'processing' ? 'from-purple-500 to-purple-600' :
            'from-success to-emerald-500'
          }`}>
            <div className="w-16 h-16 mx-auto mb-4 bg-white/20 rounded-full flex items-center justify-center">
              {currentStatus === 'approved' ? (
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              ) : currentStatus === 'rejected' ? (
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : currentStatus === 'processing' ? (
                <svg className="w-8 h-8 animate-spin" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              ) : (
                <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              )}
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold mb-2">
              {currentStatus === 'submitted' ? 'Application Submitted!' :
               currentStatus === 'processing' ? 'Application Being Processed' :
               currentStatus === 'approved' ? 'Application Approved!' :
               currentStatus === 'rejected' ? 'Application Rejected' :
               'Application Details'}
            </h1>
            <p className="opacity-90">
              {currentStatus === 'submitted' ? 'Your passport application has been successfully submitted.' :
               currentStatus === 'processing' ? 'Your application is currently under review.' :
               currentStatus === 'approved' ? 'Congratulations! Your passport will be dispatched soon.' :
               currentStatus === 'rejected' ? 'Unfortunately, your application was not approved.' :
               `Status: ${currentStatus}`}
            </p>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Application ID */}
            <div className="text-center p-4 rounded-xl bg-primary-50 border border-primary-200">
              <p className="text-xs text-muted uppercase tracking-wider mb-1">Application ID</p>
              <p className="text-xl font-mono font-bold text-primary-800">{application.applicationId}</p>
              <p className="text-xs text-muted mt-1">Save this ID for future reference</p>
            </div>

            {/* ===== STATUS TIMELINE ===== */}
            <div className="p-5 rounded-xl bg-gray-50 border border-bdcolor">
              <h3 className="text-sm font-semibold text-content mb-5 flex items-center gap-2">
                <svg className="w-4 h-4 text-primary-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
                Application Status Timeline
              </h3>

              {/* Visual Step Progress (horizontal for desktop) */}
              <div className="hidden sm:flex items-center justify-between mb-8 px-2">
                {(isRejected ? ['draft', 'submitted', 'rejected'] : allSteps).map((step, i, arr) => {
                  const isCompleted = completedStatuses.includes(step);
                  const isCurrent = step === currentStatus;
                  const conf = timelineConfig[step];
                  return (
                    <div key={step} className="flex items-center flex-1 last:flex-initial">
                      <div className="flex flex-col items-center">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg transition-all ${
                          isCurrent ? `bg-gradient-to-br ${conf.gradient} text-white shadow-lg ring-4 ${conf.ring}` :
                          isCompleted ? `${conf.color}` :
                          'bg-gray-200 text-gray-400'
                        }`}>
                          {conf.icon}
                        </div>
                        <p className={`text-xs mt-2 font-medium text-center ${isCurrent ? 'text-content' : isCompleted ? 'text-subcontent' : 'text-muted'}`}>
                          {conf.label}
                        </p>
                      </div>
                      {i < arr.length - 1 && (
                        <div className={`flex-1 h-1 mx-2 rounded-full mt-[-20px] ${
                          completedStatuses.includes(arr[i + 1]) ? 'bg-gradient-to-r from-primary-400 to-primary-500' :
                          isCompleted ? 'bg-gradient-to-r from-primary-400 to-gray-200' :
                          'bg-gray-200'
                        }`} />
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Vertical Timeline (detailed with timestamps) */}
              <div className="space-y-0">
                {timeline.map((entry, i) => {
                  const isLast = i === timeline.length - 1;
                  const conf = timelineConfig[entry.status] || timelineConfig.draft;
                  return (
                    <div key={i} className="relative pl-12 pb-6 last:pb-0">
                      {!isLast && (
                        <div className="absolute left-[19px] top-[40px] bottom-0 w-0.5 bg-gradient-to-b from-primary-200 to-bdcolor" />
                      )}
                      <div className={`absolute left-0 top-0 w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                        isLast ? `bg-gradient-to-br ${conf.gradient} text-white shadow-md ring-4 ${conf.ring}` : `${conf.color}`
                      }`}>
                        {conf.icon}
                      </div>
                      <div>
                        <p className={`text-sm font-semibold ${isLast ? 'text-content' : 'text-subcontent'}`}>
                          {conf.label}
                        </p>
                        <p className="text-xs text-muted">{formatDateTime(entry.timestamp)}</p>
                        {entry.remarks && (
                          <p className="text-xs text-subcontent mt-1 bg-white rounded-lg px-3 py-1.5 border border-bdcolor inline-block">
                            💬 {entry.remarks}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Admin Remarks (if rejected) */}
              {application.adminRemarks && currentStatus === 'rejected' && (
                <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200">
                  <p className="text-xs font-semibold text-red-800 mb-1">Reason for Rejection</p>
                  <p className="text-sm text-red-700">{application.adminRemarks}</p>
                </div>
              )}
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 rounded-lg bg-gray-50">
                <p className="text-xs text-muted mb-0.5">Type</p>
                <p className="text-sm font-medium text-content">
                  {application.applicationType === 'fresh' ? 'Fresh Passport' : 'Re-issue'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-gray-50">
                <p className="text-xs text-muted mb-0.5">Service</p>
                <p className="text-sm font-medium text-content capitalize">{application.serviceType}</p>
              </div>
              <div className="p-3 rounded-lg bg-gray-50">
                <p className="text-xs text-muted mb-0.5">Applicant</p>
                <p className="text-sm font-medium text-content">
                  {application.personalInfo?.firstName} {application.personalInfo?.lastName}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-gray-50">
                <p className="text-xs text-muted mb-0.5">Submitted On</p>
                <p className="text-sm font-medium text-content">{formatDate(application.submittedAt || application.updatedAt)}</p>
              </div>
            </div>

            {/* Appointment Info */}
            {appointment && (
              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
                <h3 className="text-sm font-semibold text-blue-800 mb-2">📅 Appointment Details</h3>
                <div className="text-sm text-blue-700 space-y-1">
                  <p>Date: <span className="font-medium">{new Date(appointment.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span></p>
                  <p>Time: <span className="font-medium">{appointment.timeSlot}</span></p>
                  <p>Center: <span className="font-medium">{appointment.center}</span></p>
                </div>
              </div>
            )}

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={handleDownload}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-primary-700 bg-primary-50 border border-primary-200 rounded-xl hover:bg-primary-100 transition-colors cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Download Summary
              </button>
              <Link
                to="/dashboard"
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-primary-700 rounded-xl hover:from-primary-700 hover:to-primary-800 transition-all shadow-md"
              >
                Go to Dashboard
              </Link>
            </div>

            {/* Next Steps */}
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
              <h3 className="text-sm font-semibold text-amber-800 mb-2">📋 What Happens Next?</h3>
              <ol className="list-decimal list-inside text-xs text-amber-700 space-y-1.5">
                <li>Your application will be reviewed by the passport office</li>
                <li>You'll receive updates via email on your application status</li>
                <li>Visit the passport office on your appointment date with original documents</li>
                <li>After verification, your passport will be dispatched to your address</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
