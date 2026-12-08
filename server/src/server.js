const path = require('path');
const { randomBytes } = require('crypto');
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const isDemo = process.argv.includes('--demo');
if (isDemo) {
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:27017/lifeflow_demo';
  process.env.PORT = '5001';
  process.env.CLIENT_URL = 'http://localhost:5174';
  process.env.JWT_SECRET = randomBytes(32).toString('hex');
  process.env.LIFEFLOW_IN_APP_ONLY = 'true';
}

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

// Connect to MongoDB then start Express server
connectDB()
  .then(() => {
    const listener = isDemo ? { port: Number(PORT), host: 'localhost' } : PORT;
    app.listen(listener, () => {
      console.log(`[Server] Emergency Blood Matching API running on http://localhost:${PORT}`);
      console.log(`[Server] Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  })
  .catch((err) => {
    console.error('[Server Start Error]', err);
  });
