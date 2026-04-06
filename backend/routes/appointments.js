const express = require('express');
const Appointment = require('../models/Appointment');
const auth = require('../middleware/auth');

const router = express.Router();

const TIME_SLOTS = [
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM',
  '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
  '02:00 PM', '02:30 PM', '03:00 PM', '03:30 PM',
  '04:00 PM', '04:30 PM'
];

// GET /api/appointments/slots?date=YYYY-MM-DD — Available slots
router.get('/slots', auth, async (req, res) => {
  try {
    const { date } = req.query;
    if (!date) {
      return res.status(400).json({ error: 'Date is required.' });
    }

    const bookedAppointments = await Appointment.find({ date, status: 'booked' });
    const bookedSlots = bookedAppointments.map(a => a.timeSlot);

    const availableSlots = TIME_SLOTS.map(slot => ({
      time: slot,
      available: !bookedSlots.includes(slot)
    }));

    res.json({ date, slots: availableSlots });
  } catch (error) {
    console.error('Slots error:', error);
    res.status(500).json({ error: 'Failed to fetch slots.' });
  }
});

// POST /api/appointments — Book appointment
router.post('/', auth, async (req, res) => {
  try {
    const { applicationId, date, timeSlot, center } = req.body;

    if (!applicationId || !date || !timeSlot) {
      return res.status(400).json({ error: 'Application ID, date, and time slot are required.' });
    }

    // Check if slot is still available
    const existing = await Appointment.findOne({ date, timeSlot, center: center || 'Passport Seva Kendra - Central', status: 'booked' });
    if (existing) {
      return res.status(400).json({ error: 'This slot is no longer available. Please choose another.' });
    }

    // Cancel any previous appointment for this application
    await Appointment.updateMany(
      { applicationId, userId: req.userId, status: 'booked' },
      { status: 'cancelled' }
    );

    const appointment = new Appointment({
      applicationId,
      userId: req.userId,
      date,
      timeSlot,
      center: center || 'Passport Seva Kendra - Central'
    });

    await appointment.save();

    res.status(201).json({
      message: 'Appointment booked successfully!',
      appointment
    });
  } catch (error) {
    console.error('Book appointment error:', error);
    if (error.code === 11000) {
      return res.status(400).json({ error: 'This slot was just booked. Please choose another.' });
    }
    res.status(500).json({ error: 'Failed to book appointment.' });
  }
});

// GET /api/appointments/:applicationId — Get appointment for application
router.get('/:applicationId', auth, async (req, res) => {
  try {
    const appointment = await Appointment.findOne({
      applicationId: req.params.applicationId,
      userId: req.userId,
      status: 'booked'
    });

    res.json({ appointment });
  } catch (error) {
    console.error('Get appointment error:', error);
    res.status(500).json({ error: 'Failed to fetch appointment.' });
  }
});

module.exports = router;
