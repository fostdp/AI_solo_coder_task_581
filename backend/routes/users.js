const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { isTimezoneValid } = require('../middleware/timezone');
const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { username, email, password, timezone } = req.body;

    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ message: 'User already exists' });
    }

    user = new User({ 
      username, 
      email, 
      password,
      timezone: timezone && isTimezoneValid(timezone) ? timezone : 'UTC'
    });
    await user.save();

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        timezone: user.timezone
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        timezone: user.timezone
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('badges')
      .populate('groups');
    
    res.json({
      id: user._id,
      username: user.username,
      email: user.email,
      avatar: user.avatar,
      badges: user.badges,
      groups: user.groups,
      timezone: user.timezone
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/timezone', auth, async (req, res) => {
  try {
    const { timezone } = req.body;

    if (!timezone || !isTimezoneValid(timezone)) {
      return res.status(400).json({ message: 'Invalid timezone' });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { timezone },
      { new: true }
    );

    res.json({
      message: 'Timezone updated successfully',
      timezone: user.timezone
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
