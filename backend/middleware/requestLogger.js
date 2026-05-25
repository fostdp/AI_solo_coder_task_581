const morgan = require('morgan');
const { logger, stream } = require('../utils/logger');

morgan.token('user', (req) => {
  return req.user ? req.user._id : 'unauthenticated';
});

morgan.token('requestId', (req) => {
  return req.requestId || 'N/A';
});

const logFormat = ':remote-addr - :user [:date[iso]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" - :response-time ms';

const requestLogger = morgan(logFormat, {
  stream,
  skip: (req, res) => {
    return req.path === '/health' || res.statusCode < 400;
  }
});

const requestLoggerMiddleware = (req, res, next) => {
  const start = Date.now();
  const { method, url, ip } = req;

  req.requestId = Math.random().toString(36).substring(7);

  res.on('finish', () => {
    const duration = Date.now() - start;
    const { statusCode } = res;
    const userId = req.user ? req.user._id : 'guest';

    const logData = {
      method,
      url,
      statusCode,
      duration,
      ip,
      userId,
      requestId: req.requestId,
      userAgent: req.get('user-agent')
    };

    if (statusCode >= 500) {
      logger.error(`Server error: ${method} ${url}`, logData);
    } else if (statusCode >= 400) {
      logger.warn(`Client error: ${method} ${url}`, logData);
    } else if (process.env.NODE_ENV !== 'production') {
      logger.info(`Request: ${method} ${url}`, logData);
    }
  });

  next();
};

module.exports = { requestLogger, requestLoggerMiddleware };
