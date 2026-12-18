const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');

const connectDB = require('./config/connect');

dotenv.config();

const app = express();

// MIDDLEWARE
const allowedOrigins = (
  process.env.FRONTEND_URL || 'http://localhost:5173'
).split(',').map((origin) => origin.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static property images
app.use(
  '/uploads',
  express.static(path.join(__dirname, 'uploads'))
);
// HEALTH CHECK
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'PropEase API is running',
    version: '1.0.0',
  });
});

// API ROUTES
const userRoutes = require('./routes/userRoutes');
const ownerRoutes = require('./routes/ownerRoutes');
const adminRoutes = require('./routes/adminRoutes');

console.log('USER ROUTES:', typeof userRoutes);
console.log('OWNER ROUTES:', typeof ownerRoutes);
console.log('ADMIN ROUTES:', typeof adminRoutes);

app.use('/api/user', userRoutes);
app.use('/api/owner', ownerRoutes);
app.use('/api/admin', adminRoutes);

// NOT FOUND
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'API endpoint not found',
  });
});

// ERROR HANDLER
app.use((error, req, res, next) => {
  console.error(error);

  if (error.name === 'MulterError') {
    return res.status(400).json({
      success: false,
      message:
        error.code === 'LIMIT_FILE_SIZE'
          ? 'Maximum image size is 5 MB'
          : error.message,
    });
  }

  return res.status(400).json({
    success: false,
    message: error.message || 'A server error occurred',
  });
});

// START SERVER
const PORT = process.env.PORT || 8000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log('================================');
      console.log('       PROPEASE BACKEND');
      console.log('================================');
      console.log(`Server: http://localhost:${PORT}`);
      console.log('Database: Connected');
      console.log('Status: Running');
      console.log('================================');
    });

  } catch (error) {
    console.error('Failed to start the server:', error.message);
    process.exit(1);
  }
};

startServer();