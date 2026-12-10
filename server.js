require('dotenv').config({ quiet: true });
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const seedDatabase = require('./scripts/seedData');
const surveyRoutes = require('./routes/surveys');
const { User } = require('./models');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper endpoint to list seeded users (handy for switching stub user in UI/demo)
app.get('/api/users', async (req, res) => {
  const users = await User.find().select('-password');
  res.json(users);
});

// Member 2: F3 & F4 routes
app.use('/api/surveys', surveyRoutes);

const PORT = process.env.PORT || 5000;

if (require.main === module) {
  connectDB()
    .then(async ({ isMemory }) => {
      if (isMemory) {
        await seedDatabase();
      }
      app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
    })
    .catch((err) => {
      console.error('Failed to connect to DB:', err.message);
      process.exit(1);
    });
}

module.exports = app;
