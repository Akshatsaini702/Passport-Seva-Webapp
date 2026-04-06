import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../utils/api';

export default function AppointmentBooking() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState('');
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [existingAppointment, setExistingAppointment] = useState(null);
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Set minimum date to tomorrow
  const getMinDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().split('T')[0];
  };

  const getMaxDate = () => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  };

  useEffect(() => {
    fetchExisting();
  }, [id]);

  const fetchExisting = async () => {
    try {
      const res = await api.get(`/appointments/${id}`);
      if (res.data.appointment) {
        setExistingAppointment(res.data.appointment);
      }
    } catch (err) {
      console.error('Failed to fetch appointment:', err);
    }
  };

  const fetchSlots = async (date) => {
    setLoading(true);
    setError('');
    setSelectedSlot('');
    try {
      const res = await api.get(`/appointments/slots?date=${date}`);
      setSlots(res.data.slots);
    } catch (err) {
      setError('Failed to load available slots.');
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);
    if (date) fetchSlots(date);
  };

  const handleBook = async () => {
    if (!selectedDate || !selectedSlot) {
      setError('Please select a date and time slot.');
      return;
    }

    setBooking(true);
    setError('');

    try {
      const res = await api.post('/appointments', {
        applicationId: id,
        date: selectedDate,
        timeSlot: selectedSlot
      });
      setSuccess('Appointment booked successfully!');
      setExistingAppointment(res.data.appointment);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to book appointment.');
    } finally {
      setBooking(false);
    }
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr + 'T00:00:00').toLocaleDateString('en-IN', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
    });
  };

  return (
    <div className="min-h-[calc(100vh-64px)] bg-surfacealt py-6 sm:py-8">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 animate-fade-in-up">
          <button onClick={() => navigate(`/documents/${id}`)} className="flex items-center gap-1 text-sm text-subcontent hover:text-content transition-colors cursor-pointer">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Back to Documents
          </button>
        </div>

        <div className="bg-white rounded-2xl border border-bdcolor p-6 sm:p-8 animate-fade-in-up" style={{ animationDelay: '0.05s' }}>
          <h1 className="text-2xl font-bold text-content mb-1">Book Appointment</h1>
          <p className="text-sm text-subcontent mb-6">
            Select a convenient date and time for your passport office visit.
          </p>

          {/* Existing Appointment */}
          {existingAppointment && (
            <div className="mb-6 p-4 rounded-xl bg-green-50 border border-green-200 animate-fade-in-up">
              <div className="flex items-start gap-3">
                <span className="text-2xl">✅</span>
                <div>
                  <h3 className="text-sm font-semibold text-green-800">Appointment Booked</h3>
                  <p className="text-sm text-green-700 mt-1">
                    📅 {formatDate(existingAppointment.date)}<br />
                    🕐 {existingAppointment.timeSlot}<br />
                    📍 {existingAppointment.center}
                  </p>
                  <p className="text-xs text-green-600 mt-2">You can rebook if you need a different slot.</p>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {success && !existingAppointment && (
            <div className="mb-4 p-3 rounded-lg bg-green-50 border border-green-200 text-green-700 text-sm">
              {success}
            </div>
          )}

          {/* Date Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-content mb-2">
              Select Date <span className="text-error">*</span>
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  min={getMinDate()}
                  max={getMaxDate()}
                  className="w-full px-4 py-3 rounded-xl border border-bdcolor bg-white text-content focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                />
              </div>
            </div>
            <p className="text-xs text-muted mt-1">
              Appointments available from tomorrow, up to 30 days ahead.
            </p>
          </div>

          {/* Time Slots */}
          {selectedDate && (
            <div className="animate-fade-in-up">
              <label className="block text-sm font-medium text-content mb-3">
                Available Time Slots — {formatDate(selectedDate)}
              </label>

              {loading ? (
                <div className="flex items-center justify-center py-10">
                  <svg className="animate-spin h-6 w-6 text-primary-600" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                </div>
              ) : (
                <>
                  {/* Morning Slots */}
                  <div className="mb-4">
                    <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">🌅 Morning</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {slots.filter(s => s.time.includes('AM')).map(slot => (
                        <button
                          key={slot.time}
                          onClick={() => slot.available && setSelectedSlot(slot.time)}
                          disabled={!slot.available}
                          className={`py-2.5 px-3 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                            selectedSlot === slot.time
                              ? 'bg-primary-600 text-white shadow-md ring-2 ring-primary-300'
                              : slot.available
                              ? 'bg-gray-50 text-content border border-bdcolor hover:border-primary-300 hover:bg-primary-50'
                              : 'bg-gray-100 text-muted line-through cursor-not-allowed'
                          }`}
                        >
                          {slot.time}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Afternoon Slots */}
                  <div>
                    <p className="text-xs font-semibold text-muted uppercase tracking-wider mb-2">🌤️ Afternoon</p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {slots.filter(s => s.time.includes('PM')).map(slot => (
                        <button
                          key={slot.time}
                          onClick={() => slot.available && setSelectedSlot(slot.time)}
                          disabled={!slot.available}
                          className={`py-2.5 px-3 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                            selectedSlot === slot.time
                              ? 'bg-primary-600 text-white shadow-md ring-2 ring-primary-300'
                              : slot.available
                              ? 'bg-gray-50 text-content border border-bdcolor hover:border-primary-300 hover:bg-primary-50'
                              : 'bg-gray-100 text-muted line-through cursor-not-allowed'
                          }`}
                        >
                          {slot.time}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Book Button */}
          {selectedDate && selectedSlot && (
            <div className="mt-6 p-4 rounded-xl bg-primary-50 border border-primary-200 animate-fade-in-up">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-primary-800">Your Selection</p>
                  <p className="text-sm text-primary-700">📅 {formatDate(selectedDate)} at 🕐 {selectedSlot}</p>
                </div>
                <button
                  onClick={handleBook}
                  disabled={booking}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-primary-600 to-primary-700 rounded-xl hover:from-primary-700 hover:to-primary-800 disabled:opacity-50 transition-all shadow-md cursor-pointer"
                >
                  {booking ? 'Booking...' : 'Confirm Booking'}
                </button>
              </div>
            </div>
          )}

          {/* Info */}
          <div className="mt-6 p-4 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-800">
            <p className="font-semibold mb-1">📋 What to bring</p>
            <ul className="list-disc list-inside text-xs text-blue-700 space-y-1">
              <li>Original documents (ID proof, address proof, DOB proof)</li>
              <li>Printed copy of application receipt</li>
              <li>2 passport-size photographs</li>
              <li>Application fee (if not paid online)</li>
            </ul>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6">
          <Link
            to={`/documents/${id}`}
            className="px-5 py-2.5 text-sm font-medium text-subcontent bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
          >
            ← Documents
          </Link>
          <Link
            to={`/apply/${id}`}
            className="px-5 py-2.5 text-sm font-medium text-primary-700 bg-primary-50 rounded-xl hover:bg-primary-100 transition-colors"
          >
            ← Back to Form
          </Link>
        </div>
      </div>
    </div>
  );
}
