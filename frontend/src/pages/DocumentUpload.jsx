import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../utils/api';

const DOC_TYPES = [
  {
    type: 'photo',
    title: 'Passport Photo',
    desc: 'Recent colour photograph with white background',
    requirements: '2x2 inches, white background, front-facing, no glasses',
    formats: 'JPG, PNG (max 2MB)',
    icon: '📸',
    required: true
  },
  {
    type: 'id_proof',
    title: 'Identity Proof',
    desc: 'Aadhaar Card, Voter ID, PAN Card, or Driving License',
    requirements: 'Any one government-issued photo ID, clearly visible',
    formats: 'JPG, PNG, PDF (max 5MB)',
    icon: '🪪',
    required: true
  },
  {
    type: 'address_proof',
    title: 'Address Proof',
    desc: 'Aadhaar Card, Utility Bill, Bank Statement, or Rent Agreement',
    requirements: 'Must match the address provided in your application',
    formats: 'JPG, PNG, PDF (max 5MB)',
    icon: '🏠',
    required: true
  },
  {
    type: 'dob_proof',
    title: 'Date of Birth Proof',
    desc: 'Birth Certificate, School Leaving Certificate, or Aadhaar Card',
    requirements: 'Must clearly show your date of birth',
    formats: 'JPG, PNG, PDF (max 5MB)',
    icon: '📅',
    required: true
  },
  {
    type: 'old_passport',
    title: 'Old Passport (if re-issue)',
    desc: 'First and last page of your existing passport',
    requirements: 'Only required for passport re-issue applications',
    formats: 'JPG, PNG, PDF (max 5MB)',
    icon: '📕',
    required: false
  }
];

export default function DocumentUpload() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(null);
  const [error, setError] = useState('');
  const [expandedDoc, setExpandedDoc] = useState(null);

  useEffect(() => {
    fetchDocuments();
  }, [id]);

  const fetchDocuments = async () => {
    try {
      const res = await api.get(`/documents/${id}`);
      setDocuments(res.data.documents);
    } catch (err) {
      console.error('Failed to fetch documents:', err);
    }
  };

  const handleUpload = async (docType, file) => {
    setUploading(docType);
    setError('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('docType', docType);

    try {
      await api.post(`/documents/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      await fetchDocuments();
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed. Please try again.');
    } finally {
      setUploading(null);
    }
  };

  const getUploadedDoc = (docType) => {
    return documents.find(d => d.docType === docType);
  };

  const uploadedCount = DOC_TYPES.filter(d => d.required && getUploadedDoc(d.type)).length;
  const requiredCount = DOC_TYPES.filter(d => d.required).length;

  return (
    <div className="min-h-[calc(100vh-64px)] bg-surfacealt py-6 sm:py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 animate-fade-in-up">
          <button onClick={() => navigate(`/apply/${id}`)} className="flex items-center gap-1 text-sm text-subcontent hover:text-content transition-colors cursor-pointer">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to Application
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-bdcolor p-6 sm:p-8 mb-6 animate-fade-in-up" style={{ animationDelay: '0.05s' }}>
          <h1 className="text-2xl font-bold text-content mb-1">Upload Documents</h1>
          <p className="text-sm text-subcontent mb-4">Upload the required documents to proceed with your application.</p>

          {/* Progress */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-primary-50 border border-primary-200 mb-6">
            <div className="text-2xl">📎</div>
            <div className="flex-1">
              <div className="text-sm font-semibold text-primary-800">
                {uploadedCount} of {requiredCount} required documents uploaded
              </div>
              <div className="w-full bg-primary-200 rounded-full h-1.5 mt-1">
                <div
                  className="bg-primary-600 h-1.5 rounded-full transition-all"
                  style={{ width: `${(uploadedCount / requiredCount) * 100}%` }}
                />
              </div>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm mb-4">
              {error}
            </div>
          )}
        </div>

        {/* Document Cards */}
        <div className="space-y-3">
          {DOC_TYPES.map((doc, i) => {
            const uploaded = getUploadedDoc(doc.type);
            const isExpanded = expandedDoc === doc.type;

            return (
              <div
                key={doc.type}
                className="bg-white rounded-xl border border-bdcolor overflow-hidden transition-all animate-fade-in-up"
                style={{ animationDelay: `${0.1 + i * 0.05}s` }}
              >
                <div
                  className="flex items-center gap-4 p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => setExpandedDoc(isExpanded ? null : doc.type)}
                >
                  <span className="text-2xl">{doc.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-content">{doc.title}</h3>
                      {doc.required && <span className="text-xs text-error font-medium">Required</span>}
                    </div>
                    <p className="text-xs text-muted truncate">{doc.desc}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    {uploaded ? (
                      <span className="flex items-center gap-1 text-xs font-medium text-success bg-green-50 px-2.5 py-1 rounded-full">
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                        Uploaded
                      </span>
                    ) : (
                      <span className="text-xs text-muted">Not uploaded</span>
                    )}
                    <svg className={`w-4 h-4 text-muted transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 border-t border-bdcolor pt-3 animate-fade-in-up">
                    <div className="mb-3 p-3 rounded-lg bg-blue-50 border border-blue-100">
                      <p className="text-xs font-semibold text-blue-800 mb-1">📋 Requirements</p>
                      <p className="text-xs text-blue-700">{doc.requirements}</p>
                      <p className="text-xs text-blue-600 mt-1">Accepted: {doc.formats}</p>
                    </div>

                    {uploaded && (
                      <div className="mb-3 p-3 rounded-lg bg-green-50 border border-green-100 flex items-center justify-between">
                        <div>
                          <p className="text-xs font-medium text-green-800">{uploaded.fileName}</p>
                          <p className="text-xs text-green-600">{(uploaded.fileSize / 1024).toFixed(1)} KB</p>
                        </div>
                        <span className="text-xs text-green-700">✅ Uploaded</span>
                      </div>
                    )}

                    <label className="flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-primary-300 rounded-xl text-sm font-medium text-primary-700 bg-primary-50 hover:bg-primary-100 cursor-pointer transition-colors">
                      {uploading === doc.type ? (
                        <span className="flex items-center gap-2">
                          <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                          </svg>
                          Uploading...
                        </span>
                      ) : (
                        <>
                          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                          </svg>
                          {uploaded ? 'Replace File' : 'Choose File'}
                        </>
                      )}
                      <input
                        type="file"
                        className="hidden"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={(e) => {
                          if (e.target.files[0]) handleUpload(doc.type, e.target.files[0]);
                        }}
                        disabled={uploading === doc.type}
                      />
                    </label>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between mt-6">
          <Link
            to={`/apply/${id}`}
            className="px-5 py-2.5 text-sm font-medium text-subcontent bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
          >
            ← Back to Form
          </Link>
          <Link
            to={`/appointment/${id}`}
            className="flex items-center gap-1.5 px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-primary-700 rounded-xl hover:from-primary-700 hover:to-primary-800 transition-all shadow-md"
          >
            Book Appointment →
          </Link>
        </div>
      </div>
    </div>
  );
}
