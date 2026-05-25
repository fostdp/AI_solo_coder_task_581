const express = require('express');
const Habit = require('../models/Habit');
const Checkin = require('../models/Checkin');
const auth = require('../middleware/auth');
const router = express.Router();

router.post('/', auth, async (req, res) => {
  try {
    const { name, description, icon, color, frequency, targetDays } = req.body;
    
    const habit = new Habit({
      user: req.user._id,
      name,
      description,
      icon,
      color,
      frequency,
      targetDays
    });

    await habit.save();
    res.status(201).json(habit);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const habits = await Habit.find({ user: req.user._id, isActive: true });
    res.json(habits);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    const habit = await Habit.findById(req.params.id);
    
    if (!habit || habit.user.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: 'Habit not found' });
    }

    res.json(habit);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.put('/:id', auth, async (req, res) => {
  try {
    const { name, description, icon, color, frequency, targetDays, isActive } = req.body;
    
    let habit = await Habit.findById(req.params.id);
    
    if (!habit || habit.user.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: 'Habit not found' });
    }

    habit = await Habit.findByIdAndUpdate(
      req.params.id,
      { name, description, icon, color, frequency, targetDays, isActive },
      { new: true }
    );

    res.json(habit);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const habit = await Habit.findById(req.params.id);
    
    if (!habit || habit.user.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: 'Habit not found' });
    }

    await Habit.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'Habit deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id/stats', auth, async (req, res) => {
  try {
    const habit = await Habit.findById(req.params.id);
    
    if (!habit || habit.user.toString() !== req.user._id.toString()) {
      return res.status(404).json({ message: 'Habit not found' });
    }

    const checkins = await Checkin.find({ 
      habit: req.params.id, 
      user: req.user._id,
      status: 'completed'
    }).sort({ date: -1 });

    let currentStreak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < checkins.length; i++) {
      const checkinDate = new Date(checkins[i].date);
      checkinDate.setHours(0, 0, 0, 0);
      
      const diffDays = Math.floor((today - checkinDate) / (1000 * 60 * 60 * 24));
      
      if (diffDays === i) {
        currentStreak++;
      } else {
        break;
      }
    }

    const totalCheckins = checkins.length;

    res.json({
      currentStreak,
      totalCheckins,
      checkins
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
