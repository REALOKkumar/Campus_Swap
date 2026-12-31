require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { Server } = require('socket.io');
const { connectToDB } = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const listingRoutes = require('./routes/listingRoutes');
const chatRoutes = require('./routes/chatRoutes');
const orderRoutes = require('./routes/orderRoutes');
const { registerChatSocket } = require('./sockets/chatSocket');
const { ApiError } = require('./utils/ApiError');

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const io = new Server(server, {
  cors: {
    origin: allowedOrigin,
    credentials: true,
  },
});

app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.get('/health', (req, res) => {
  res.status(200).json({ ok: true, service: 'campus-swap-api' });
});

app.use('/api/auth', authRoutes);
app.use('/api/listings', listingRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/orders', orderRoutes);

registerChatSocket(io);

// Centralized error handler (must stay after all routes)
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError') {
    return res.status(400).json({ ok: false, message: err.message });
  }
  if (err.code === 11000) {
    return res.status(409).json({ ok: false, message: 'Duplicate account field.' });
  }
  const statusCode = err instanceof ApiError ? err.statusCode : 500;
  res.status(statusCode).json({
    ok: false,
    message: err.message || 'Internal server error',
  });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectToDB(process.env.MONGO_URI);
<<<<<<< HEAD
    server.listen(PORT, () => {
=======
    server.listen(PORT, '0.0.0.0', () => {
>>>>>>> 87b1c3dab1b322a2267578052de0cb46ff49e0b2
      console.log(`Server running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Startup failed:', err.message);
    process.exit(1);
  }
}

startServer();
