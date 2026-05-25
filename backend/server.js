const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const { timezoneMiddleware } = require('./middleware/timezone');
const { requestLoggerMiddleware } = require('./middleware/requestLogger');
const { logger } = require('./utils/logger');

const app = express();

app.use(cors());
app.use(express.json());
app.use(requestLoggerMiddleware);

mongoose.connect(process.env.MONGODB_URI)
  .then(() => logger.info('MongoDB connected'))
  .catch(err => logger.error('MongoDB connection error:', err));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/users', require('./routes/users'));
app.use(timezoneMiddleware);
app.use('/api/habits', require('./routes/habits'));
app.use('/api/checkins', require('./routes/checkins'));
app.use('/api/groups', require('./routes/groups'));
app.use('/api/badges', require('./routes/badges'));

app.use((err, req, res, next) => {
  logger.error('Unhandled error:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method
  });
  res.status(500).json({ message: 'Internal server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => logger.info(`Server running on port ${PORT}`));
