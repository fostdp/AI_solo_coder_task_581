const DEFAULT_TIMEZONE = 'UTC';

const timezoneMiddleware = async (req, res, next) => {
  try {
    let timezone = DEFAULT_TIMEZONE;
    let timezoneSource = 'default';

    const acceptTimezone = req.header('Accept-Timezone');
    if (acceptTimezone && isTimezoneValid(acceptTimezone)) {
      timezone = acceptTimezone;
      timezoneSource = 'request_header';
    }

    if (req.user && req.user.timezone && isTimezoneValid(req.user.timezone)) {
      timezone = req.user.timezone;
      timezoneSource = 'user_profile';
    }

    if (!isTimezoneValid(timezone)) {
      timezone = DEFAULT_TIMEZONE;
      timezoneSource = 'default_fallback';
    }

    req.timezone = timezone;
    req.timezoneSource = timezoneSource;

    next();
  } catch (error) {
    req.timezone = DEFAULT_TIMEZONE;
    req.timezoneSource = 'error_fallback';
    next();
  }
};

function isTimezoneValid(tz) {
  if (!tz || typeof tz !== 'string') return false;
  
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch (e) {
    return false;
  }
}

function getDateInTimezone(date, timezone) {
  return new Date(date.toLocaleString('en-US', { timeZone: timezone }));
}

function startOfDayInTimezone(timezone) {
  const now = new Date();
  const localDate = getDateInTimezone(now, timezone);
  localDate.setHours(0, 0, 0, 0);
  return localDate;
}

function formatDateInTimezone(date, timezone) {
  return new Date(date.toLocaleString('en-US', { 
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }));
}

module.exports = {
  timezoneMiddleware,
  isTimezoneValid,
  getDateInTimezone,
  startOfDayInTimezone,
  formatDateInTimezone,
  DEFAULT_TIMEZONE
};
