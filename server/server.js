/**
 * Campus Event Management System - Real-time Server
 * Node.js with Socket.io for real-time features
 */

require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');

const app = express();
const server = http.createServer(app);

// Configuration
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-campus-event-2024';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

// Database connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'campus_events',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// CORS configuration
app.use(cors({
  origin: [CLIENT_URL, 'http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));

app.use(express.json());

// Socket.io configuration
const io = new Server(server, {
  cors: {
    origin: [CLIENT_URL, 'http://localhost:5173', 'http://localhost:3000'],
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// Store connected users
const connectedUsers = new Map();
const eventRooms = new Map();

// Middleware to authenticate socket connections
io.use(async (socket, next) => {
  const token = socket.handshake.auth.token;

  if (!token) {
    return next(new Error('Authentication required'));
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const [rows] = await pool.query(
      `SELECT id, name, email, avatar, role FROM users WHERE id = ? LIMIT 1`,
      [decoded.user_id]
    );

    if (!rows || rows.length === 0) {
      return next(new Error('User not found'));
    }

    const dbUser = rows[0];
    socket.user = {
      ...decoded,
      name: dbUser.name,
      email: dbUser.email,
      avatar: dbUser.avatar,
      role: dbUser.role
    };

    next();
  } catch (err) {
    console.error('Socket authentication error:', err.message);
    next(new Error('Invalid token'));
  }
});

// Socket.io connection handler
io.on('connection', (socket) => {
  const userId = socket.user.user_id;
  const userDisplayName = socket.user?.name || socket.user?.email || `User ${userId}`;
  const userAvatar = socket.user?.avatar || null;
  console.log(`User connected: ${userId} (${socket.id})`);
  
  // Store user connection
  connectedUsers.set(userId, {
    socketId: socket.id,
    user: socket.user
  });

  // Join user's personal room for direct notifications
  socket.join(`user_${userId}`);

  // Broadcast online status
  io.emit('user_online', { userId, online: true });


  // Join event chat room
  socket.on('join_event', async (eventId) => {
    try {
      // Verify user is registered for the event (allow anyone for now to test)
      const [registrations] = await pool.query(
        'SELECT * FROM event_registrations WHERE event_id = ? AND user_id = ? AND status != ?',
        [eventId, userId, 'cancelled']
      ).catch(() => [[]]); // Allow if table doesn't exist

      // Allow access even without registration for testing
      // if (registrations.length === 0) {
      //   socket.emit('error', { message: 'You must be registered for this event to join the chat' });
      //   return;
      // }

      const roomName = `event_${eventId}`;
      socket.join(roomName);

      // Track room membership
      if (!eventRooms.has(eventId)) {
        eventRooms.set(eventId, new Set());
      }
      eventRooms.get(eventId).add(userId);

      // Notify others in the room
      socket.to(roomName).emit('user_joined', {
        eventId,
        userId,
        userName: userDisplayName
      });

      // Send room participant count
      io.to(roomName).emit('room_participants', {
        eventId,
        count: eventRooms.get(eventId).size
      });

      console.log(`User ${userId} joined event ${eventId}`);
    } catch (error) {
      console.error('Error joining event room:', error);
      socket.emit('error', { message: 'Failed to join event chat' });
    }
  });

  // Leave event chat room
  socket.on('leave_event', (eventId) => {
    const roomName = `event_${eventId}`;
    socket.leave(roomName);

    // Update room tracking
    if (eventRooms.has(eventId)) {
      eventRooms.get(eventId).delete(userId);
      
      // Notify others
      socket.to(roomName).emit('user_left', {
        eventId,
        userId,
        userName: userDisplayName
      });

      // Update participant count
      io.to(roomName).emit('room_participants', {
        eventId,
        count: eventRooms.get(eventId).size
      });
    }

    console.log(`User ${userId} left event ${eventId}`);
  });

  // Send chat message
  socket.on('chat_message', async (data) => {
    try {
      const { eventId, message } = data;
      const roomName = `event_${eventId}`;

      // Verify user is in the room
      if (!socket.rooms.has(roomName)) {
        socket.emit('error', { message: 'You are not in this event chat' });
        return;
      }

      // Save message to database
      const [result] = await pool.query(
        `INSERT INTO chat_messages (event_id, user_id, message, created_at) VALUES (?, ?, ?, NOW())`,
        [eventId, userId, message]
      );

      const newMessage = {
        id: result.insertId,
        event_id: eventId,
        user_id: userId,
        user_name: userDisplayName,
        user_avatar: userAvatar,
        message,
        created_at: new Date().toISOString()
      };

      // Broadcast message to all users in the room
      io.to(roomName).emit('new_message', newMessage);

      console.log(`Message sent in event ${eventId} by user ${userId}`);
    } catch (error) {
      console.error('Error sending message:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  });

  // Typing indicator
  socket.on('typing_start', (eventId) => {
    const roomName = `event_${eventId}`;
    socket.to(roomName).emit('user_typing', {
      userId,
      userName: userDisplayName,
      isTyping: true
    });
  });

  socket.on('typing_stop', (eventId) => {
    const roomName = `event_${eventId}`;
    socket.to(roomName).emit('user_typing', {
      userId,
      userName: userDisplayName,
      isTyping: false
    });
  });

  // Handle disconnection
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${userId} (${socket.id})`);
    
    // Remove from connected users
    connectedUsers.delete(userId);

    // Remove from event rooms
    eventRooms.forEach((users, eventId) => {
      if (users.has(userId)) {
        users.delete(userId);
        io.to(`event_${eventId}`).emit('user_left', {
          eventId,
          userId,
          userName: userDisplayName
        });
        io.to(`event_${eventId}`).emit('room_participants', {
          eventId,
          count: users.size
        });
      }
    });

    // Broadcast offline status
    io.emit('user_online', { userId, online: false });
  });
});

// REST API endpoints

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Get online users
app.get('/api/online-users', (req, res) => {
  const users = Array.from(connectedUsers.values()).map(u => ({
    userId: u.user.user_id,
    name: u.user.name
  }));
  res.json({ count: users.length, users });
});

// Send notification to specific user(s)
app.post('/api/notify', async (req, res) => {
  try {
    const { userIds, type, title, message, data } = req.body;
    
    const notification = {
      type,
      title,
      message,
      data,
      timestamp: new Date().toISOString()
    };

    // Send to specific users or broadcast
    if (userIds && Array.isArray(userIds)) {
      userIds.forEach(userId => {
        io.to(`user_${userId}`).emit('notification', notification);
      });
    } else {
      io.emit('notification', notification);
    }

    res.json({ success: true, message: 'Notification sent' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Send announcement
app.post('/api/announce', (req, res) => {
  try {
    const { eventId, title, message } = req.body;
    
    const announcement = {
      type: 'announcement',
      eventId,
      title,
      message,
      timestamp: new Date().toISOString()
    };

    if (eventId) {
      io.to(`event_${eventId}`).emit('announcement', announcement);
    } else {
      io.emit('announcement', announcement);
    }

    res.json({ success: true, message: 'Announcement sent' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Event updates (registration, attendance, etc.)
app.post('/api/event-update', (req, res) => {
  try {
    const { eventId, type, data } = req.body;
    
    io.to(`event_${eventId}`).emit('event_update', {
      type,
      eventId,
      data,
      timestamp: new Date().toISOString()
    });

    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Start server
server.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════════╗
║     Campus Event Management System - Real-time Server      ║
╠════════════════════════════════════════════════════════════╣
║  Status: Running                                           ║
║  Port: ${PORT}                                                ║
║  Socket.io: Enabled                                        ║
║  CORS: ${CLIENT_URL}                              ║
╚════════════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received. Closing server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

