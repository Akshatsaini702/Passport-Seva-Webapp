const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const User = require('./models/User');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}
app.use('/uploads', express.static(uploadsDir));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/applications', require('./routes/applications'));
app.use('/api/documents', require('./routes/documents'));
app.use('/api/appointments', require('./routes/appointments'));
app.use('/api/admin', require('./routes/admin'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Seed demo user + admin user
async function seedUsers() {
  try {
    // Demo regular user
    const existingDemo = await User.findOne({ email: 'hire-me@anshumat.org' });
    if (!existingDemo) {
      const user = new User({
        name: 'Anshumat (Demo)',
        email: 'hire-me@anshumat.org',
        password: 'HireMe@2025!',
        role: 'user'
      });
      await user.save();
      console.log('✅ Demo user seeded: hire-me@anshumat.org');
    } else {
      console.log('ℹ️  Demo user already exists.');
    }

    // Admin user
    const existingAdmin = await User.findOne({ email: 'admin@passportseva.gov.in' });
    if (!existingAdmin) {
      const admin = new User({
        name: 'Admin Officer',
        email: 'admin@passportseva.gov.in',
        password: 'Admin@2025!',
        role: 'admin'
      });
      await admin.save();
      console.log('✅ Admin user seeded: admin@passportseva.gov.in');
    } else {
      // Ensure existing admin has admin role
      if (existingAdmin.role !== 'admin') {
        existingAdmin.role = 'admin';
        await existingAdmin.save();
        console.log('✅ Updated existing admin user role.');
      }
      console.log('ℹ️  Admin user already exists.');
    }
  } catch (error) {
    console.error('Failed to seed users:', error.message);
  }
}

// Connect to MongoDB and start server
const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/passport-seva';

mongoose.connect(MONGODB_URI)
  .then(async () => {
    console.log('✅ Connected to MongoDB');
    await seedUsers();
    app.listen(PORT, () => {
      console.log(`🚀 Server running on http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err.message);
    process.exit(1);
  });

module.exports = app;
