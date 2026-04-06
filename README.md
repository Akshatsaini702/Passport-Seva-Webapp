# Passport Seva — Smart Passport Application System

## 1. What it is made
This is a full-stack MERN passport application system designed with UX-first thinking. It simplifies the passport application process for first-time applicants, students, and non-tech-savvy users.

The system is composed of:
- **A Frontend Application**: Built with React and Vite, featuring a multi-step guided application form, dashboard, status tracking, dark mode, and an admin panel.
- **A Backend API**: Powered by Node.js and Express, handling user authentication, application processing, document uploads, and appointment scheduling.
- **A Database**: Using MongoDB to store user data, forms, documents, and application statuses securely.

Key Features include:
- Multi-step form with debounced auto-save.
- Guided document upload and visual appointment booking.
- Real-time application status timeline.
- Comprehensive admin panel to review and manage applications.

## 2. Tech Stack Used
![React](https://img.shields.io/badge/React-Vite-blue) ![Node.js](https://img.shields.io/badge/Node.js-Express-green) ![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-brightgreen) ![Tailwind](https://img.shields.io/badge/Tailwind_CSS-v4-blue)

- **Frontend**: React (Vite) for a fast dev server and modern tooling. Tailwind CSS v4 for utility-first styling.
- **Backend**: Node.js + Express for a lightweight, JavaScript full-stack consistency, great for REST APIs.
- **Database**: MongoDB + Mongoose for a flexible schema perfect for evolving form data and validation.
- **Authentication**: JWT Auth for stateless authentication, removing the need for traditional session management.

## 3. Problem and Solutions (What it fixes in the real world)

The current real-world passport application process (like Passport Seva Online) often suffers from poor user experience, leading to anxiety and abandoned applications.

**The Problems it fixes:**
- **Long, single-page forms**: Users get overwhelmed.
- **Unclear document requirements**: Causes confusion over what to bring.
- **No progress saving**: Closing the browser means losing all entered data.
- **Confusing technical language**: Non-tech users struggle with jargon.
- **Poor appointment booking UX**: Hard to find and schedule slots.

**The Solutions it provides:**
- **Progressive Disclosure**: Breaks the long form into 5 manageable steps, reducing cognitive overload and errors by allowing users to focus on one section at a time.
- **Auto-save System**: Drafts are saved automatically with real-time visual feedback ("Saving...", "Saved ✓"), eliminating anxiety about losing progress.
- **Guided Document Uploads**: Each document upload provides clear instructions on what is needed, why, and accepted formats.
- **Visual Appointment Grid**: Replaces confusing dropdowns with a visual grid of morning/afternoon time slots.
- **Application Status Timeline**: A visual tracker showing the journey from draft to approved/rejected with timestamps.

By applying product design thinking, this system demonstrates how technology can make essential bureaucratic government services accessible, friendly, and efficient for everyone.

## 4. Basic steps to setup it

### Prerequisites
- Node.js v18+
- MongoDB running locally on port 27017

### Backend Setup
1. Open a terminal and navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the server (runs on `http://localhost:5000`):
   ```bash
   npm run dev
   ```

### Frontend Setup
1. Open a new terminal and navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server (runs on `http://localhost:5173`):
   ```bash
   npm run dev
   ```

### Demo Credentials
The following users are automatically seeded when the backend starts:

**Regular User:**
- Email: `hire-me@anshumat.org`
- Password: `HireMe@2025!`

**Admin User:**
- Email: `admin@passportseva.gov.in`
- Password: `Admin@2025!`
