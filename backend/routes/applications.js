const express = require('express');
const Application = require('../models/Application');
const auth = require('../middleware/auth');

const router = express.Router();

// POST /api/applications — Create new application
router.post('/', auth, async (req, res) => {
  try {
    const { applicationType, serviceType } = req.body;

    const application = new Application({
      userId: req.userId,
      applicationType: applicationType || 'fresh',
      serviceType: serviceType || 'normal',
      status: 'draft',
      currentStep: 1
    });

    await application.save();

    res.status(201).json({
      message: 'Application created successfully.',
      application
    });
  } catch (error) {
    console.error('Create application error:', error);
    res.status(500).json({ error: 'Failed to create application.' });
  }
});

// GET /api/applications — List user's applications
router.get('/', auth, async (req, res) => {
  try {
    const applications = await Application.find({ userId: req.userId })
      .sort({ updatedAt: -1 });

    res.json({ applications });
  } catch (error) {
    console.error('List applications error:', error);
    res.status(500).json({ error: 'Failed to fetch applications.' });
  }
});

// GET /api/applications/:id — Get single application
router.get('/:id', auth, async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      userId: req.userId
    });

    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    res.json({ application });
  } catch (error) {
    console.error('Get application error:', error);
    res.status(500).json({ error: 'Failed to fetch application.' });
  }
});

// GET /api/applications/:id/timeline — Get status timeline
router.get('/:id/timeline', auth, async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      userId: req.userId
    }).select('statusHistory status applicationId adminRemarks');

    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    res.json({
      timeline: application.statusHistory,
      currentStatus: application.status,
      applicationId: application.applicationId,
      adminRemarks: application.adminRemarks
    });
  } catch (error) {
    console.error('Get timeline error:', error);
    res.status(500).json({ error: 'Failed to fetch timeline.' });
  }
});

// PUT /api/applications/:id — Update/autosave draft
router.put('/:id', auth, async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      userId: req.userId
    });

    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    if (application.status !== 'draft') {
      return res.status(400).json({ error: 'Cannot edit a submitted application.' });
    }

    const allowedFields = [
      'applicationType', 'serviceType', 'currentStep',
      'personalInfo', 'addressInfo', 'familyInfo'
    ];

    allowedFields.forEach(field => {
      if (req.body[field] !== undefined) {
        if (typeof req.body[field] === 'object' && !Array.isArray(req.body[field])) {
          application[field] = { ...application[field]?.toObject?.() || application[field], ...req.body[field] };
        } else {
          application[field] = req.body[field];
        }
      }
    });

    application.lastSavedAt = new Date();
    await application.save();

    res.json({
      message: 'Application saved.',
      application,
      lastSavedAt: application.lastSavedAt
    });
  } catch (error) {
    console.error('Update application error:', error);
    res.status(500).json({ error: 'Failed to save application.' });
  }
});

// POST /api/applications/:id/submit — Submit application
router.post('/:id/submit', auth, async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      userId: req.userId
    });

    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    if (application.status !== 'draft') {
      return res.status(400).json({ error: 'Application already submitted.' });
    }

    // Basic validation
    const { personalInfo } = application;
    if (!personalInfo.firstName || !personalInfo.lastName || !personalInfo.dateOfBirth) {
      return res.status(400).json({
        error: 'Please complete all required personal details before submitting.'
      });
    }

    application.status = 'submitted';
    application.submittedAt = new Date();
    application.currentStep = 5;

    // Add to status history
    application.statusHistory.push({
      status: 'submitted',
      timestamp: new Date(),
      remarks: 'Application submitted by applicant'
    });

    await application.save();

    res.json({
      message: 'Application submitted successfully!',
      application
    });
  } catch (error) {
    console.error('Submit application error:', error);
    res.status(500).json({ error: 'Failed to submit application.' });
  }
});

// GET /api/applications/:id/summary — Generate JSON summary
router.get('/:id/summary', auth, async (req, res) => {
  try {
    const application = await Application.findOne({
      _id: req.params.id,
      userId: req.userId
    }).populate('userId', 'name email');

    if (!application) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    const summary = {
      applicationId: application.applicationId,
      status: application.status,
      applicationType: application.applicationType,
      serviceType: application.serviceType,
      personalInfo: application.personalInfo,
      addressInfo: application.addressInfo,
      familyInfo: application.familyInfo,
      submittedAt: application.submittedAt,
      createdAt: application.createdAt,
      applicantAccount: {
        name: application.userId.name,
        email: application.userId.email
      }
    };

    res.json({ summary });
  } catch (error) {
    console.error('Summary error:', error);
    res.status(500).json({ error: 'Failed to generate summary.' });
  }
});

module.exports = router;
