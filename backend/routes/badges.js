const express = require('express');
const Badge = require('../models/Badge');
const User = require('../models/User');
const auth = require('../middleware/auth');
const router = express.Router();

router.get('/', auth, async (req, res) => {
  try {
    const badges = await Badge.find({});
    res.json(badges);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/my-badges', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate('badges');
    res.json(user.badges);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
