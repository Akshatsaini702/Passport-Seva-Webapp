const express = require('express');
const Application = require('../models/Application');
const User = require('../models/User');
const Document = require('../models/Document');
const Appointment = require('../models/Appointment');
const adminAuth = require('../middleware/adminAuth');

const router = express.Router();

// GET /api/admin/stats — Dashboard statistics
router.get('/stats', adminAuth, async (req, res) => {
  try {
    const [totalApps, totalUsers, statusCounts] = await Promise.all([
      Application.countDocuments(),
      User.countDocuments({ role: 'user' }),
      Application.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ])
    ]);

    const stats = {
      totalApplications: totalApps,
      totalUsers,
      byStatus: {}
    };

    statusCounts.forEach(s => {
      stats.byStatus[s._id] = s.count;
    });

    // Recent applications (last 7 days)
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    stats.recentApplications = await Application.countDocuments({
      createdAt: { $gte: weekAgo }
    });

    res.json({ stats });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ error: 'Failed to fetch stats.' });
  }
});

// GET /api/admin/applications — List all applications with filters
router.get('/applications', adminAuth, async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const query = {};

    if (status && status !== 'all') {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { applicationId: { $regex: search, $options: 'i' } },
        { 'personalInfo.firstName': { $regex: search, $options: 'i' } },
        { 'personalInfo.lastName': { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [applications, total] = await Promise.all([
      Application.find(query)
        .populate('userId', 'name email')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(parseInt(limit)),
      Application.countDocuments(query)
    ]);

    res.json({
      applications,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit))
      }
    });
  } catch (error) {
    console.error('Admin list applications error:', error);
    res.status(500).json({ error: 'Failed to fetch applications.' });
  }
});

// GET /api/admin/applications/:id — Get full application details
router.get('/applications/:id', adminAuth, async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('userId', 'name email phone');

    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    // Also fetch documents and appointment
    const [documents, appointment] = await Promise.all([
      Document.find({ applicationId: application._id }),
      Appointment.findOne({ applicationId: application._id })
    ]);

    res.json({ application, documents, appointment });
  } catch (error) {
    console.error('Admin get application error:', error);
    res.status(500).json({ error: 'Failed to fetch application.' });
  }
});

// PUT /api/admin/applications/:id/status — Update application status
router.put('/applications/:id/status', adminAuth, async (req, res) => {
  try {
    const { status, remarks } = req.body;

    if (!status) {
      return res.status(400).json({ error: 'Status is required.' });
    }

    const validStatuses = ['submitted', 'processing', 'approved', 'rejected'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }

    const application = await Application.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    if (application.status === 'draft') {
      return res.status(400).json({ error: 'Cannot change status of a draft application.' });
    }

    application.status = status;
    if (remarks) {
      application.adminRemarks = remarks;
    }

    // Add to status history
    application.statusHistory.push({
      status,
      timestamp: new Date(),
      remarks: remarks || `Status updated to ${status}`,
      updatedBy: req.userId
    });

    await application.save();

    res.json({
      message: `Application status updated to ${status}.`,
      application
    });
  } catch (error) {
    console.error('Admin update status error:', error);
    res.status(500).json({ error: 'Failed to update status.' });
  }
});

// GET /api/admin/users — List all users
router.get('/users', adminAuth, async (req, res) => {
  try {
    const users = await User.find({})
      .select('-password')
      .sort({ createdAt: -1 });

    // Get application counts for each user
    const userIds = users.map(u => u._id);
    const appCounts = await Application.aggregate([
      { $match: { userId: { $in: userIds } } },
      { $group: { _id: '$userId', count: { $sum: 1 } } }
    ]);

    const countMap = {};
    appCounts.forEach(a => { countMap[a._id.toString()] = a.count; });

    const usersWithCounts = users.map(u => ({
      ...u.toObject(),
      applicationCount: countMap[u._id.toString()] || 0
    }));

    res.json({ users: usersWithCounts });
  } catch (error) {
    console.error('Admin list users error:', error);
    res.status(500).json({ error: 'Failed to fetch users.' });
  }
});

module.exports = router;
