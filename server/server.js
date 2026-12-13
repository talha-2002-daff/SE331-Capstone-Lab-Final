const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
require('dotenv').config({ quiet: true });
const connectDB = require('./config/db');
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const surveyRoutes = require('./routes/surveyRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { isDevAuthEnabled } = require('./middleware/devAuth');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());

app.get('/', (req, res) => {
  res.json({ success: true, message: 'API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/surveys', surveyRoutes);

app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not set. Add it to server/.env');
    }
    await connectDB();
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      if (isDevAuthEnabled()) {
        console.log('Development auth stub is ENABLED (x-dev-user-email / x-dev-user-id headers)');
      }
    });
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
};

startServer();
