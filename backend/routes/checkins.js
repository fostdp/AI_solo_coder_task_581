const express = require('express');
const Checkin = require('../models/Checkin');
const Habit = require('../models/Habit');
const User = require('../models/User');
const Badge = require('../models/Badge');
const auth = require('../middleware/auth');
const { formatDateInTimezone } = require('../middleware/timezone');
const router = express.Router();

const checkAndAwardBadge = async (userId, timezone) => {
  try {
    const checkins = await Checkin.find({ 
      user: userId, 
      status: 'completed' 
    }).sort({ date: -1 });

    let currentStreak = 0;
    const today = new Date();
    const todayLocal = formatDateInTimezone(today, timezone);
    todayLocal.setHours(0, 0, 0, 0);

    for (let i = 0; i < checkins.length; i++) {
      const checkinDateLocal = formatDateInTimezone(new Date(checkins[i].date), timezone);
      checkinDateLocal.setHours(0, 0, 0, 0);
      const diffDays = Math.floor((todayLocal - checkinDateLocal) / (1000 * 60 * 60 * 24));
      if (diffDays === i) {
        currentStreak++;
      } else {
        break;
      }
    }

    if (currentStreak >= 7) {
      let badge = await Badge.findOne({ 'requirement.type': 'streak', 'requirement.value': 7 });
      
      if (!badge) {
        badge = new Badge({
          name: '7天连续打卡',
          description: '连续打卡7天获得的成就徽章',
          icon: '🔥',
          requirement: {
            type: 'streak',
            value: 7
          }
        });
        await badge.save();
      }

      const user = await User.findById(userId);
      if (user && !user.badges.some(badgeId => badgeId.toString() === badge._id.toString())) {
        user.badges.push(badge._id);
        await user.save();
      }
    }
  } catch (error) {
    console.error('Error awarding badge:', error);
  }
};

router.post('/', auth, async (req, res) => {
  try {
    const { habitId, date, note } = req.body;

    const habit = await Habit.findById(habitId);
    if (!habit || habit.user.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: 'Habit not found' });
    }

    const timezone = req.timezone;
    const checkinDate = formatDateInTimezone(new Date(date), timezone);
    checkinDate.setHours(0, 0, 0, 0);

    let checkin = await Checkin.findOne({
      user: req.user._id,
      habit: habitId,
      date: checkinDate
    });

    if (checkin) {
      return res.status(400).json({ message: 'Already checked in for this date' });
    }

    checkin = new Checkin({
      user: req.user._id,
      habit: habitId,
      date: checkinDate,
      note,
      timezone
    });

    await checkin.save();
    await checkAndAwardBadge(req.user._id, timezone);

    res.status(201).json({
      ...checkin.toObject(),
      timezone: req.timezone,
      timezoneSource: req.timezoneSource
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/habit/:habitId', auth, async (req, res) => {
  try {
    const checkins = await Checkin.find({
      user: req.user._id,
      habit: req.params.habitId
    }).sort({ date: -1 });

    res.json(checkins);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/today', auth, async (req, res) => {
  try {
    const today = new Date();
    const todayLocal = formatDateInTimezone(today, req.timezone);
    todayLocal.setHours(0, 0, 0, 0);

    const checkins = await Checkin.find({
      user: req.user._id,
      date: todayLocal
    }).populate('habit');

    res.json({
      checkins,
      timezone: req.timezone,
      timezoneSource: req.timezoneSource
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const checkin = await Checkin.findById(req.params.id);
    
    if (!checkin || checkin.user.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: 'Checkin not found' });
    }

    await Checkin.findByIdAndDelete(req.params.id);
    res.json({ message: 'Checkin deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
