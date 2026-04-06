import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../utils/api';

const INDIAN_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  'Delhi', 'Jammu & Kashmir', 'Ladakh',
  'Andaman & Nicobar', 'Chandigarh', 'Dadra & Nagar Haveli', 'Lakshadweep', 'Puducherry'
];

const STEPS = [
  { num: 1, title: 'Application Type', desc: 'Choose your application type' },
  { num: 2, title: 'Personal Details', desc: 'Your basic information' },
  { num: 3, title: 'Address', desc: 'Present & permanent address' },
  { num: 4, title: 'Family & Emergency', desc: 'Family information' },
  { num: 5, title: 'Review & Submit', desc: 'Verify and submit' },
];

export default function ApplicationForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [saveStatus, setSaveStatus] = useState('idle'); // idle | saving | saved | error
  const [lastSaved, setLastSaved] = useState(null);
  const saveTimeoutRef = useRef(null);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    applicationType: 'fresh',
    serviceType: 'normal',
    personalInfo: {
      firstName: '', lastName: '', dateOfBirth: '', gender: '',
      phone: '', email: '', placeOfBirth: '', maritalStatus: ''
    },
    addressInfo: {
      presentAddress: { line1: '', line2: '', city: '', state: '', pincode: '' },
      permanentAddress: { line1: '', line2: '', city: '', state: '', pincode: '' },
      sameAsPresent: false
    },
    familyInfo: {
      fatherName: '', motherName: '', spouseName: '',
      emergencyContactName: '', emergencyContactPhone: '', emergencyContactRelation: ''
    }
  });

  // Fetch existing application
  useEffect(() => {
    if (id && id !== 'new') {
      fetchApplication();
    } else {
      setLoading(false);
    }
  }, [id]);

  const fetchApplication = async () => {
    try {
      const res = await api.get(`/applications/${id}`);
      const app = res.data.application;
      setFormData({
        applicationType: app.applicationType || 'fresh',
        serviceType: app.serviceType || 'normal',
        personalInfo: { ...formData.personalInfo, ...app.personalInfo },
        addressInfo: {
          presentAddress: { ...formData.addressInfo.presentAddress, ...app.addressInfo?.presentAddress },
          permanentAddress: { ...formData.addressInfo.permanentAddress, ...app.addressInfo?.permanentAddress },
          sameAsPresent: app.addressInfo?.sameAsPresent || false
        },
        familyInfo: { ...formData.familyInfo, ...app.familyInfo }
      });
      setStep(app.currentStep || 1);
      setLastSaved(app.lastSavedAt);
    } catch (err) {
      console.error('Failed to fetch application:', err);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  // Autosave with debounce
  const autosave = useCallback(async (data, currentStep) => {
    if (!id || id === 'new') return;
    setSaveStatus('saving');
    try {
      const res = await api.put(`/applications/${id}`, { ...data, currentStep });
      setSaveStatus('saved');
      setLastSaved(res.data.lastSavedAt);
      setTimeout(() => setSaveStatus('idle'), 3000);
    } catch (err) {
      console.error('Autosave failed:', err);
      setSaveStatus('error');
    }
  }, [id]);

  const triggerAutosave = useCallback((data, currentStep) => {
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(() => autosave(data, currentStep), 1500);
  }, [autosave]);

  // Update form data and trigger autosave
  const updateField = (section, field, value) => {
    setFormData(prev => {
      const updated = { ...prev };
      if (section) {
        updated[section] = { ...updated[section], [field]: value };
      } else {
        updated[field] = value;
      }

      // Handle "same as present" for address
      if (section === 'addressInfo' && field === 'sameAsPresent' && value) {
        updated.addressInfo.permanentAddress = { ...updated.addressInfo.presentAddress };
      }

      triggerAutosave(updated, step);
      return updated;
    });
    // Clear error for this field
    setErrors(prev => ({ ...prev, [`${section}.${field}`]: undefined }));
  };

  const updateNestedField = (section, subsection, field, value) => {
    setFormData(prev => {
      const updated = { ...prev };
      updated[section] = {
        ...updated[section],
        [subsection]: { ...updated[section][subsection], [field]: value }
      };

      if (section === 'addressInfo' && subsection === 'presentAddress' && updated.addressInfo.sameAsPresent) {
        updated.addressInfo.permanentAddress = { ...updated.addressInfo.presentAddress };
      }

      triggerAutosave(updated, step);
      return updated;
    });
    setErrors(prev => ({ ...prev, [`${section}.${subsection}.${field}`]: undefined }));
  };

  // Validation
  const validateStep = (stepNum) => {
    const newErrors = {};

    if (stepNum === 2) {
      if (!formData.personalInfo.firstName.trim()) newErrors['personalInfo.firstName'] = 'First name is required';
      if (!formData.personalInfo.lastName.trim()) newErrors['personalInfo.lastName'] = 'Last name is required';
      if (!formData.personalInfo.dateOfBirth) newErrors['personalInfo.dateOfBirth'] = 'Date of birth is required';
      if (!formData.personalInfo.gender) newErrors['personalInfo.gender'] = 'Gender is required';
      if (!formData.personalInfo.phone.trim()) newErrors['personalInfo.phone'] = 'Phone number is required';
      else if (!/^\d{10}$/.test(formData.personalInfo.phone)) newErrors['personalInfo.phone'] = 'Enter a valid 10-digit phone number';
      if (!formData.personalInfo.email.trim()) newErrors['personalInfo.email'] = 'Email is required';
    }

    if (stepNum === 3) {
      if (!formData.addressInfo.presentAddress.line1.trim()) newErrors['addressInfo.presentAddress.line1'] = 'Address line 1 is required';
      if (!formData.addressInfo.presentAddress.city.trim()) newErrors['addressInfo.presentAddress.city'] = 'City is required';
      if (!formData.addressInfo.presentAddress.state) newErrors['addressInfo.presentAddress.state'] = 'State is required';
      if (!formData.addressInfo.presentAddress.pincode.trim()) newErrors['addressInfo.presentAddress.pincode'] = 'Pincode is required';
      else if (!/^\d{6}$/.test(formData.addressInfo.presentAddress.pincode)) newErrors['addressInfo.presentAddress.pincode'] = 'Enter a valid 6-digit pincode';
    }

    if (stepNum === 4) {
      if (!formData.familyInfo.fatherName.trim()) newErrors['familyInfo.fatherName'] = "Father's name is required";
      if (!formData.familyInfo.motherName.trim()) newErrors['familyInfo.motherName'] = "Mother's name is required";
      if (!formData.familyInfo.emergencyContactName.trim()) newErrors['familyInfo.emergencyContactName'] = 'Emergency contact name is required';
      if (!formData.familyInfo.emergencyContactPhone.trim()) newErrors['familyInfo.emergencyContactPhone'] = 'Emergency contact phone is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (step < 5 && validateStep(step)) {
      const next = step + 1;
      setStep(next);
      autosave(formData, next);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const prevStep = () => {
    if (step > 1) {
      const prev = step - 1;
      setStep(prev);
      autosave(formData, prev);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await api.post(`/applications/${id}/submit`);
      navigate(`/confirmation/${id}`);
    } catch (err) {
      console.error('Submit failed:', err);
      setErrors({ submit: err.response?.data?.error || 'Failed to submit. Please try again.' });
    } finally {
      setSubmitting(false);
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    return new Date(dateStr).toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit', hour12: true
    });
  };

  const InputField = ({ label, error, required, children }) => (
    <div>
      <label className="block text-sm font-medium text-content mb-1.5">
        {label} {required && <span className="text-error">*</span>}
      </label>
      {children}
      {error && (
        <p className="mt-1 text-xs text-error flex items-center gap-1">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4m0 4h.01" />
          </svg>
          {error}
        </p>
      )}
    </div>
  );

  const inputClass = (errorKey) =>
    `w-full px-4 py-2.5 rounded-xl border ${errors[errorKey] ? 'border-error ring-1 ring-error/20' : 'border-bdcolor'} bg-white text-content placeholder-muted focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all text-sm`;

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

  return (
    <div className="min-h-[calc(100vh-64px)] bg-surfacealt py-6 sm:py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {/* Autosave Status Bar */}
        <div className="flex items-center justify-between mb-4 animate-fade-in-up">
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-1 text-sm text-subcontent hover:text-content transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to Dashboard
          </button>
          <div className="flex items-center gap-2 text-xs">
            {saveStatus === 'saving' && (
              <span className="flex items-center gap-1.5 text-amber-600">
                <svg className="animate-spin h-3.5 w-3.5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Saving...
              </span>
            )}
            {saveStatus === 'saved' && (
              <span className="flex items-center gap-1.5 text-success">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                Saved
              </span>
            )}
            {saveStatus === 'error' && (
              <span className="text-error">Save failed</span>
            )}
            {lastSaved && saveStatus === 'idle' && (
              <span className="text-muted">Last saved at {formatTime(lastSaved)}</span>
            )}
          </div>
        </div>

        {/* Step Progress */}
        <div className="bg-white rounded-2xl border border-bdcolor p-4 sm:p-6 mb-6 animate-fade-in-up" style={{ animationDelay: '0.05s' }}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-content">Step {step} of {STEPS.length}</h2>
            <span className="text-xs text-muted">{Math.round((step / STEPS.length) * 100)}% complete</span>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div
              className="bg-gradient-to-r from-primary-500 to-accent-500 h-2 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${(step / STEPS.length) * 100}%` }}
            />
          </div>
          <div className="hidden sm:flex items-center justify-between mt-3">
            {STEPS.map((s) => (
              <button
                key={s.num}
                onClick={() => {
                  if (s.num < step) {
                    setStep(s.num);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }}
                className={`flex items-center gap-1.5 text-xs transition-colors cursor-pointer ${
                  s.num === step ? 'text-primary-700 font-semibold' :
                  s.num < step ? 'text-success hover:text-success' : 'text-muted'
                }`}
              >
                <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                  s.num === step ? 'bg-primary-600 text-white' :
                  s.num < step ? 'bg-success text-white' : 'bg-gray-200 text-muted'
                }`}>
                  {s.num < step ? '✓' : s.num}
                </span>
                <span className="hidden lg:inline">{s.title}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Form Content */}
        <div className="bg-white rounded-2xl border border-bdcolor p-6 sm:p-8 animate-slide-in-right" key={step}>
          <div className="mb-6">
            <h3 className="text-xl font-bold text-content">{STEPS[step - 1].title}</h3>
            <p className="text-sm text-subcontent mt-1">{STEPS[step - 1].desc}</p>
          </div>

          {/* Step 1: Application Type */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-content mb-3">Application Type</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'fresh', label: 'Fresh Passport', desc: 'First-time application', icon: '🆕' },
                    { value: 'reissue', label: 'Re-issue', desc: 'Renewal or replacement', icon: '🔄' },
                  ].map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateField(null, 'applicationType', opt.value)}
                      className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        formData.applicationType === opt.value
                          ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-200'
                          : 'border-bdcolor hover:border-primary-200 hover:bg-gray-50'
                      }`}
                    >
                      <span className="text-2xl">{opt.icon}</span>
                      <div className="mt-2 text-sm font-semibold text-content">{opt.label}</div>
                      <div className="text-xs text-subcontent">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-content mb-3">Service Type</label>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'normal', label: 'Normal', desc: '4–6 weeks processing', icon: '📄' },
                    { value: 'tatkal', label: 'Tatkal', desc: '1–3 days processing', icon: '⚡' },
                  ].map(opt => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateField(null, 'serviceType', opt.value)}
                      className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer ${
                        formData.serviceType === opt.value
                          ? 'border-primary-500 bg-primary-50 ring-1 ring-primary-200'
                          : 'border-bdcolor hover:border-primary-200 hover:bg-gray-50'
                      }`}
                    >
                      <span className="text-2xl">{opt.icon}</span>
                      <div className="mt-2 text-sm font-semibold text-content">{opt.label}</div>
                      <div className="text-xs text-subcontent">{opt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-800">
                <p className="font-semibold mb-1">💡 Tip</p>
                <p>Choose "Normal" if you don't need the passport urgently. Tatkal service has additional fees.</p>
              </div>
            </div>
          )}

          {/* Step 2: Personal Details */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField label="First Name" error={errors['personalInfo.firstName']} required>
                  <input type="text" value={formData.personalInfo.firstName} onChange={(e) => updateField('personalInfo', 'firstName', e.target.value)} placeholder="Enter first name" className={inputClass('personalInfo.firstName')} />
                </InputField>
                <InputField label="Last Name" error={errors['personalInfo.lastName']} required>
                  <input type="text" value={formData.personalInfo.lastName} onChange={(e) => updateField('personalInfo', 'lastName', e.target.value)} placeholder="Enter last name" className={inputClass('personalInfo.lastName')} />
                </InputField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField label="Date of Birth" error={errors['personalInfo.dateOfBirth']} required>
                  <input type="date" value={formData.personalInfo.dateOfBirth} onChange={(e) => updateField('personalInfo', 'dateOfBirth', e.target.value)} className={inputClass('personalInfo.dateOfBirth')} />
                </InputField>
                <InputField label="Gender" error={errors['personalInfo.gender']} required>
                  <select value={formData.personalInfo.gender} onChange={(e) => updateField('personalInfo', 'gender', e.target.value)} className={inputClass('personalInfo.gender')}>
                    <option value="">Select gender</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </InputField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField label="Phone Number" error={errors['personalInfo.phone']} required>
                  <input type="tel" value={formData.personalInfo.phone} onChange={(e) => updateField('personalInfo', 'phone', e.target.value)} placeholder="10-digit mobile number" maxLength={10} className={inputClass('personalInfo.phone')} />
                </InputField>
                <InputField label="Email" error={errors['personalInfo.email']} required>
                  <input type="email" value={formData.personalInfo.email} onChange={(e) => updateField('personalInfo', 'email', e.target.value)} placeholder="you@example.com" className={inputClass('personalInfo.email')} />
                </InputField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField label="Place of Birth">
                  <input type="text" value={formData.personalInfo.placeOfBirth} onChange={(e) => updateField('personalInfo', 'placeOfBirth', e.target.value)} placeholder="City of birth" className={inputClass('personalInfo.placeOfBirth')} />
                </InputField>
                <InputField label="Marital Status">
                  <select value={formData.personalInfo.maritalStatus} onChange={(e) => updateField('personalInfo', 'maritalStatus', e.target.value)} className={inputClass('personalInfo.maritalStatus')}>
                    <option value="">Select status</option>
                    <option value="single">Single</option>
                    <option value="married">Married</option>
                    <option value="divorced">Divorced</option>
                    <option value="widowed">Widowed</option>
                  </select>
                </InputField>
              </div>
            </div>
          )}

          {/* Step 3: Address */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h4 className="text-sm font-semibold text-content mb-3 flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs flex items-center justify-center font-bold">1</span>
                  Present Address
                </h4>
                <div className="space-y-3">
                  <InputField label="Address Line 1" error={errors['addressInfo.presentAddress.line1']} required>
                    <input type="text" value={formData.addressInfo.presentAddress.line1} onChange={(e) => updateNestedField('addressInfo', 'presentAddress', 'line1', e.target.value)} placeholder="House/Flat no., Building name" className={inputClass('addressInfo.presentAddress.line1')} />
                  </InputField>
                  <InputField label="Address Line 2">
                    <input type="text" value={formData.addressInfo.presentAddress.line2} onChange={(e) => updateNestedField('addressInfo', 'presentAddress', 'line2', e.target.value)} placeholder="Street, Locality" className={inputClass('addressInfo.presentAddress.line2')} />
                  </InputField>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <InputField label="City" error={errors['addressInfo.presentAddress.city']} required>
                      <input type="text" value={formData.addressInfo.presentAddress.city} onChange={(e) => updateNestedField('addressInfo', 'presentAddress', 'city', e.target.value)} placeholder="City" className={inputClass('addressInfo.presentAddress.city')} />
                    </InputField>
                    <InputField label="State" error={errors['addressInfo.presentAddress.state']} required>
                      <select value={formData.addressInfo.presentAddress.state} onChange={(e) => updateNestedField('addressInfo', 'presentAddress', 'state', e.target.value)} className={inputClass('addressInfo.presentAddress.state')}>
                        <option value="">Select</option>
                        {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </InputField>
                    <InputField label="Pincode" error={errors['addressInfo.presentAddress.pincode']} required>
                      <input type="text" value={formData.addressInfo.presentAddress.pincode} onChange={(e) => updateNestedField('addressInfo', 'presentAddress', 'pincode', e.target.value)} placeholder="6-digit" maxLength={6} className={inputClass('addressInfo.presentAddress.pincode')} />
                    </InputField>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 py-2">
                <input
                  type="checkbox"
                  id="sameAsPresent"
                  checked={formData.addressInfo.sameAsPresent}
                  onChange={(e) => updateField('addressInfo', 'sameAsPresent', e.target.checked)}
                  className="w-4 h-4 rounded border-bdcolor text-primary-600 focus:ring-primary-500"
                />
                <label htmlFor="sameAsPresent" className="text-sm text-subcontent cursor-pointer">
                  Permanent address is same as present address
                </label>
              </div>

              {!formData.addressInfo.sameAsPresent && (
                <div>
                  <h4 className="text-sm font-semibold text-content mb-3 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs flex items-center justify-center font-bold">2</span>
                    Permanent Address
                  </h4>
                  <div className="space-y-3">
                    <InputField label="Address Line 1" required>
                      <input type="text" value={formData.addressInfo.permanentAddress.line1} onChange={(e) => updateNestedField('addressInfo', 'permanentAddress', 'line1', e.target.value)} placeholder="House/Flat no., Building name" className={inputClass('')} />
                    </InputField>
                    <InputField label="Address Line 2">
                      <input type="text" value={formData.addressInfo.permanentAddress.line2} onChange={(e) => updateNestedField('addressInfo', 'permanentAddress', 'line2', e.target.value)} placeholder="Street, Locality" className={inputClass('')} />
                    </InputField>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <InputField label="City" required>
                        <input type="text" value={formData.addressInfo.permanentAddress.city} onChange={(e) => updateNestedField('addressInfo', 'permanentAddress', 'city', e.target.value)} placeholder="City" className={inputClass('')} />
                      </InputField>
                      <InputField label="State" required>
                        <select value={formData.addressInfo.permanentAddress.state} onChange={(e) => updateNestedField('addressInfo', 'permanentAddress', 'state', e.target.value)} className={inputClass('')}>
                          <option value="">Select</option>
                          {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </InputField>
                      <InputField label="Pincode" required>
                        <input type="text" value={formData.addressInfo.permanentAddress.pincode} onChange={(e) => updateNestedField('addressInfo', 'permanentAddress', 'pincode', e.target.value)} placeholder="6-digit" maxLength={6} className={inputClass('')} />
                      </InputField>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 4: Family Details */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-content flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs flex items-center justify-center font-bold">1</span>
                  Family Information
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InputField label="Father's Name" error={errors['familyInfo.fatherName']} required>
                    <input type="text" value={formData.familyInfo.fatherName} onChange={(e) => updateField('familyInfo', 'fatherName', e.target.value)} placeholder="Father's full name" className={inputClass('familyInfo.fatherName')} />
                  </InputField>
                  <InputField label="Mother's Name" error={errors['familyInfo.motherName']} required>
                    <input type="text" value={formData.familyInfo.motherName} onChange={(e) => updateField('familyInfo', 'motherName', e.target.value)} placeholder="Mother's full name" className={inputClass('familyInfo.motherName')} />
                  </InputField>
                </div>
                <InputField label="Spouse's Name">
                  <input type="text" value={formData.familyInfo.spouseName} onChange={(e) => updateField('familyInfo', 'spouseName', e.target.value)} placeholder="If applicable" className={inputClass('')} />
                </InputField>
              </div>

              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-content flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-xs flex items-center justify-center font-bold">2</span>
                  Emergency Contact
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InputField label="Contact Name" error={errors['familyInfo.emergencyContactName']} required>
                    <input type="text" value={formData.familyInfo.emergencyContactName} onChange={(e) => updateField('familyInfo', 'emergencyContactName', e.target.value)} placeholder="Emergency contact name" className={inputClass('familyInfo.emergencyContactName')} />
                  </InputField>
                  <InputField label="Contact Phone" error={errors['familyInfo.emergencyContactPhone']} required>
                    <input type="tel" value={formData.familyInfo.emergencyContactPhone} onChange={(e) => updateField('familyInfo', 'emergencyContactPhone', e.target.value)} placeholder="10-digit number" maxLength={10} className={inputClass('familyInfo.emergencyContactPhone')} />
                  </InputField>
                </div>
                <InputField label="Relation">
                  <input type="text" value={formData.familyInfo.emergencyContactRelation} onChange={(e) => updateField('familyInfo', 'emergencyContactRelation', e.target.value)} placeholder="e.g., Father, Mother, Sibling" className={inputClass('')} />
                </InputField>
              </div>
            </div>
          )}

          {/* Step 5: Review */}
          {step === 5 && (
            <div className="space-y-6">
              {errors.submit && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
                  {errors.submit}
                </div>
              )}

              {/* Application Type */}
              <div className="p-4 rounded-xl bg-gray-50 border border-bdcolor">
                <h4 className="text-sm font-semibold text-content mb-2">Application Type</h4>
                <p className="text-sm text-subcontent">
                  {formData.applicationType === 'fresh' ? 'Fresh Passport' : 'Passport Re-issue'} — {formData.serviceType === 'tatkal' ? 'Tatkal' : 'Normal'} Service
                </p>
              </div>

              {/* Personal Details */}
              <div className="p-4 rounded-xl bg-gray-50 border border-bdcolor">
                <h4 className="text-sm font-semibold text-content mb-2">Personal Details</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="text-muted">Name:</span> <span className="text-content font-medium">{formData.personalInfo.firstName} {formData.personalInfo.lastName}</span></div>
                  <div><span className="text-muted">DOB:</span> <span className="text-content font-medium">{formData.personalInfo.dateOfBirth}</span></div>
                  <div><span className="text-muted">Gender:</span> <span className="text-content font-medium capitalize">{formData.personalInfo.gender}</span></div>
                  <div><span className="text-muted">Phone:</span> <span className="text-content font-medium">{formData.personalInfo.phone}</span></div>
                  <div><span className="text-muted">Email:</span> <span className="text-content font-medium">{formData.personalInfo.email}</span></div>
                  {formData.personalInfo.placeOfBirth && <div><span className="text-muted">Place of Birth:</span> <span className="text-content font-medium">{formData.personalInfo.placeOfBirth}</span></div>}
                </div>
              </div>

              {/* Address */}
              <div className="p-4 rounded-xl bg-gray-50 border border-bdcolor">
                <h4 className="text-sm font-semibold text-content mb-2">Present Address</h4>
                <p className="text-sm text-subcontent">
                  {formData.addressInfo.presentAddress.line1}, {formData.addressInfo.presentAddress.line2 && `${formData.addressInfo.presentAddress.line2}, `}
                  {formData.addressInfo.presentAddress.city}, {formData.addressInfo.presentAddress.state} — {formData.addressInfo.presentAddress.pincode}
                </p>
              </div>

              {/* Family */}
              <div className="p-4 rounded-xl bg-gray-50 border border-bdcolor">
                <h4 className="text-sm font-semibold text-content mb-2">Family Details</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div><span className="text-muted">Father:</span> <span className="text-content font-medium">{formData.familyInfo.fatherName}</span></div>
                  <div><span className="text-muted">Mother:</span> <span className="text-content font-medium">{formData.familyInfo.motherName}</span></div>
                  {formData.familyInfo.spouseName && <div><span className="text-muted">Spouse:</span> <span className="text-content font-medium">{formData.familyInfo.spouseName}</span></div>}
                  <div><span className="text-muted">Emergency:</span> <span className="text-content font-medium">{formData.familyInfo.emergencyContactName} ({formData.familyInfo.emergencyContactPhone})</span></div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-800">
                <p className="font-semibold mb-1">⚠️ Please review carefully</p>
                <p>Once submitted, you cannot edit this application. Make sure all details are correct.</p>
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t border-bdcolor">
            <button
              onClick={prevStep}
              disabled={step === 1}
              className="flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-subcontent bg-gray-100 rounded-xl hover:bg-gray-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
              Previous
            </button>

            {step < 5 ? (
              <button
                onClick={nextStep}
                className="flex items-center gap-1.5 px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-primary-700 rounded-xl hover:from-primary-700 hover:to-primary-800 transition-all shadow-md hover:shadow-lg cursor-pointer"
              >
                Next Step
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="flex items-center gap-1.5 px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-success to-emerald-600 rounded-xl hover:from-emerald-600 hover:to-emerald-700 transition-all shadow-md disabled:opacity-50 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    Submitting...
                  </>
                ) : (
                  <>
                    Submit Application
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
