# Campus Event Management System

A comprehensive web-based platform for managing campus events, registrations, and attendance. Built with PHP, React, Bootstrap, and Node.js.

## 🌟 Features

### Core Features
- **Event Creation & Registration** - Organizations/admins can post events and students can register online
- **QR Code Attendance System** - Generates QR codes for quick attendance verification
- **Announcements & Notifications** - Real-time updates and reminders for participants
- **Feedback & Evaluation Forms** - Ratings and feedback collection after events

### Enhanced Features
- **📅 Calendar View** - FullCalendar integration for viewing upcoming events
- **🎮 Gamification System** - Points, badges, and leaderboards for active attendees
- **📜 Certificate Generation** - Automated PDF certificates for event attendees
- **📊 Analytics Dashboard** - Event statistics and insights for administrators
- **💬 Live Event Chat** - Real-time chat rooms for event discussions
- **📱 PWA Support** - Mobile-friendly Progressive Web App with offline capabilities

## 🏗️ Project Structure

```
SchoolManagement/
├── api/                    # PHP Backend API
│   ├── config/             # Configuration files
│   ├── controllers/        # API Controllers
│   ├── middleware/         # Authentication middleware
│   ├── utils/              # Utility classes
│   └── index.php           # API entry point
├── client/                 # React Frontend
│   ├── public/             # Static assets
│   └── src/
│       ├── components/     # Reusable components
│       ├── context/        # React Context providers
│       ├── layouts/        # Page layouts
│       ├── pages/          # Page components
│       ├── services/       # API services
│       └── styles/         # Global styles
├── server/                 # Node.js Real-time Server
│   └── server.js           # Socket.io server
└── database/
    └── schema.sql          # MySQL database schema
```

## 🛠️ Tech Stack

- **Backend**: PHP 8.0+, MySQL 8.0+
- **Frontend**: React 18, Vite, Bootstrap 5
- **Real-time**: Node.js, Socket.io
- **Authentication**: JWT (JSON Web Tokens)
- **Charts**: Chart.js
- **Calendar**: FullCalendar
- **QR Code**: html5-qrcode, qrcode

## 📋 Prerequisites

- PHP 8.0 or higher
- MySQL 8.0 or higher
- Node.js 18.0 or higher
- Apache with mod_rewrite enabled (XAMPP recommended)
- Composer (for PHP dependencies if needed)

## 🚀 Installation

### 1. Database Setup

```bash
# Import the database schema
mysql -u root -p < database/schema.sql
```

This will create the `campus_events` database with all tables and default data.

### 2. PHP API Configuration

Edit `api/config/database.php` with your database credentials:

```php
private $host = "localhost";
private $database = "campus_events";
private $username = "root";
private $password = "";  // Your MySQL password
```

Edit `api/config/constants.php` to update the JWT secret and base URL:

```php
define('JWT_SECRET_KEY', 'your-secret-key-here');
define('BASE_URL', 'http://localhost/SchoolManagement');
```

### 3. Frontend Setup

```bash
# Navigate to client directory
cd client

# Install dependencies
npm install

# Start development server
npm run dev
```

### 4. Node.js Real-time Server

```bash
# Navigate to server directory
cd server

# Install dependencies
npm install

# Start the server
npm start
```

### 5. Apache Configuration

Make sure the `.htaccess` file in the `api` directory is working. Ensure Apache's mod_rewrite is enabled:

```bash
# For XAMPP on Windows, it's usually enabled by default
# For Linux:
sudo a2enmod rewrite
sudo systemctl restart apache2
```

## 🔑 Default Credentials

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@campus.edu.ph | admin123 |

## 📱 User Roles

1. **Super Admin** - Full system access
2. **Org Admin** - Organization management
3. **Faculty** - Event creation and management
4. **Student** - Event registration and attendance

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Get current user

### Events
- `GET /api/events` - List events
- `GET /api/events/:id` - Get event details
- `POST /api/events` - Create event
- `POST /api/events/:id/register` - Register for event

### Attendance
- `POST /api/attendance/scan` - Scan QR code for attendance
- `GET /api/events/:id/attendance` - Get attendance list

### And many more...

## 🌐 Environment Variables

### Client (.env)
```env
VITE_API_URL=http://localhost/SchoolManagement/api
VITE_SOCKET_URL=http://localhost:3001
```

### Server (.env)
```env
PORT=3001
JWT_SECRET=your-secret-key-campus-event-2024
CLIENT_URL=http://localhost:5173
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=campus_events
```

## 📸 Screenshots

### Home Page
Modern landing page with hero section, upcoming events, and leaderboard preview.

### Dashboard
Personalized dashboard with stats, upcoming events, notifications, and badges.

### Event Calendar
FullCalendar integration with month/week/list views.

### Admin Analytics
Charts and statistics for event performance analysis.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request

## 📄 License

This project is developed for educational purposes as part of a campus event management system.

## 👥 User Guide

### For Students
1. Register an account or login
2. Browse available events
3. Register for events you're interested in
4. Scan QR codes at events for attendance
5. Submit feedback after attending
6. Earn points and badges!

### For Organizers
1. Login with org_admin or faculty role
2. Create new events from the admin dashboard
3. Manage registrations and attendance
4. Send announcements to participants
5. Generate certificates for attendees
6. View analytics for your events

### For Administrators
1. Full access to all system features
2. Manage users and organizations
3. Approve/reject pending events
4. Configure system settings
5. View overall analytics

---

Built with ❤️ for Campus Event Management

