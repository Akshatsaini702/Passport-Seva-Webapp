const express = require('express');
const multer = require('multer');
const path = require('path');
const Document = require('../models/Document');
const auth = require('../middleware/auth');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowed = ['.jpg', '.jpeg', '.png', '.pdf'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and PDF files are allowed.'));
    }
  }
});

// POST /api/documents/:applicationId — Upload document
router.post('/:applicationId', auth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const { docType } = req.body;
    if (!docType) {
      return res.status(400).json({ error: 'Document type is required.' });
    }

    // Remove existing document of same type for this application
    await Document.findOneAndDelete({
      applicationId: req.params.applicationId,
      userId: req.userId,
      docType
    });

    const document = new Document({
      applicationId: req.params.applicationId,
      userId: req.userId,
      docType,
      fileName: req.file.originalname,
      filePath: req.file.path,
      fileSize: req.file.size
    });

    await document.save();

    res.status(201).json({
      message: 'Document uploaded successfully.',
      document: {
        _id: document._id,
        docType: document.docType,
        fileName: document.fileName,
        fileSize: document.fileSize,
        createdAt: document.createdAt
      }
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: error.message || 'Failed to upload document.' });
  }
});

// GET /api/documents/:applicationId — List documents
router.get('/:applicationId', auth, async (req, res) => {
  try {
    const documents = await Document.find({
      applicationId: req.params.applicationId,
      userId: req.userId
    }).select('-filePath');

    res.json({ documents });
  } catch (error) {
    console.error('List documents error:', error);
    res.status(500).json({ error: 'Failed to fetch documents.' });
  }
});

module.exports = router;
