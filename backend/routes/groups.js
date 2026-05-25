const express = require('express');
const mongoose = require('mongoose');
const Group = require('../models/Group');
const Checkin = require('../models/Checkin');
const auth = require('../middleware/auth');
const router = express.Router();

router.post('/', auth, async (req, res) => {
  try {
    const { name, description, coverImage, challengeHabit, isPublic } = req.body;

    const now = new Date();
    const group = new Group({
      name,
      description,
      coverImage,
      creator: req.user._id,
      members: [{
        user: req.user._id,
        role: 'admin',
        joinedAt: now
      }],
      challengeHabit,
      isPublic,
      createdAt: now
    });

    await group.save();
    res.status(201).json(group);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const groups = await Group.find({ isPublic: true })
      .populate('creator', 'username avatar')
      .populate('members.user', 'username avatar');

    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/my-groups', auth, async (req, res) => {
  try {
    const groups = await Group.find({ 'members.user': req.user._id })
      .populate('creator', 'username avatar')
      .populate('members.user', 'username avatar');

    res.json(groups);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid group ID' });
    }

    const group = await Group.findById(req.params.id)
      .populate('creator', 'username avatar')
      .populate('members.user', 'username avatar');

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    res.json(group);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/:id/join', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid group ID' });
    }

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    const isMember = group.members.some(
      member => member.user.toString() === req.user._id.toString()
    );

    if (isMember) {
      return res.status(400).json({ message: 'Already a member' });
    }

    group.members.push({
      user: req.user._id,
      role: 'member',
      joinedAt: new Date()
    });

    await group.save();
    res.json(group);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.post('/:id/leave', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid group ID' });
    }

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    group.members = group.members.filter(
      member => member.user.toString() !== req.user._id.toString()
    );

    await group.save();
    res.json({ message: 'Left group successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

router.get('/:id/progress', auth, async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid group ID' });
    }

    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ message: 'Group not found' });
    }

    const isMember = group.members.some(
      member => member.user.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({ message: 'Not a member of this group' });
    }

    const memberProgress = [];

    for (const member of group.members) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const memberJoinedAt = member.joinedAt || group.createdAt;
      const challengeStartDate = group.challengeHabit?.startDate || group.createdAt;
      const startDate = memberJoinedAt > challengeStartDate ? memberJoinedAt : challengeStartDate;
      const challengeDays = Math.max(1, Math.floor((today - startDate) / (1000 * 60 * 60 * 24)) + 1);

      const checkins = await Checkin.find({
        user: member.user,
        date: { $gte: startDate }
      }).sort({ date: -1 });

      let currentStreak = 0;
      for (let i = 0; i < checkins.length; i++) {
        const checkinDate = new Date(checkins[i].date);
        checkinDate.setHours(0, 0, 0, 0);
        const diffDays = Math.floor((today - checkinDate) / (1000 * 60 * 60 * 24));
        if (diffDays === i) currentStreak++;
        else break;
      }

      const completedDays = checkins.length;
      const completionRate = Math.round((completedDays / challengeDays) * 100);

      memberProgress.push({
        userId: member.user._id,
        username: member.user.username,
        avatar: member.user.avatar,
        role: member.role,
        joinedAt: member.joinedAt,
        currentStreak,
        completedDays,
        completionRate,
        challengeDays,
        startDate
      });
    }

    res.json(memberProgress);
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
