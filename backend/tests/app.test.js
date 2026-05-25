const request = require('supertest');
const mongoose = require('mongoose');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('../models/User');
const Habit = require('../models/Habit');
const Checkin = require('../models/Checkin');
const Group = require('../models/Group');
const Badge = require('../models/Badge');

const app = express();
app.use(express.json());

const groupsRouter = require('../routes/groups');
const checkinsRouter = require('../routes/checkins');
const usersRouter = require('../routes/users');
const habitsRouter = require('../routes/habits');

app.use('/api/groups', groupsRouter);
app.use('/api/checkins', checkinsRouter);
app.use('/api/users', usersRouter);
app.use('/api/habits', habitsRouter);

process.env.JWT_SECRET = 'test-secret-key';

const auth = require('../middleware/auth');

async function createTestUser() {
  const user = new User({
    username: 'testuser',
    email: 'test@example.com',
    password: 'password123'
  });
  await user.save();
  const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  return { user, token };
}

async function createTestHabit(userId) {
  const habit = new Habit({
    user: userId,
    name: 'Test Habit',
    description: 'Test habit description',
    icon: '📝',
    color: '#4CAF50',
    frequency: 'daily'
  });
  await habit.save();
  return habit;
}

async function createTestGroup(creatorId) {
  const group = new Group({
    name: 'Test Group',
    description: 'Test group description',
    creator: creatorId,
    members: [{ user: creatorId, role: 'admin', joinedAt: new Date() }],
    isPublic: true
  });
  await group.save();
  return group;
}

describe('Timezone Test', () => {
  test('should allow checkin when UTC date changed but local timezone is still previous day', async () => {
    const { user, token } = await createTestUser();
    const habit = await createTestHabit(user._id);

    const originalTimezone = process.env.TZ;
    process.env.TZ = 'America/New_York';

    try {
      const utcDate = new Date('2024-05-20T00:30:00.000Z');
      const localDate = new Date(utcDate.toLocaleString('en-US', { timeZone: 'America/New_York' }));
      
      expect(localDate.getDate()).toBe(19);

      const checkinDate = new Date('2024-05-19T20:30:00.000Z');

      const response = await request(app)
        .post('/api/checkins')
        .set('Authorization', `Bearer ${token}`)
        .send({
          habitId: habit._id.toString(),
          date: checkinDate.toISOString(),
          note: 'Timezone test'
        });

      expect(response.status).toBe(201);
      expect(response.body.user.toString()).toBe(user._id.toString());
      expect(response.body.habit.toString()).toBe(habit._id.toString());

      const savedCheckin = await Checkin.findById(response.body._id);
      expect(savedCheckin).not.toBeNull();
    } finally {
      if (originalTimezone) {
        process.env.TZ = originalTimezone;
      } else {
        delete process.env.TZ;
      }
    }
  });
});

describe('Group Join Test', () => {
  test('should return 404 when joining non-existent group', async () => {
    const { user, token } = await createTestUser();

    const nonExistentId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .post(`/api/groups/${nonExistentId}/join`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Group not found');
  });

  test('should return 400 when joining with invalid group ID', async () => {
    const { token } = await createTestUser();

    const response = await request(app)
      .post('/api/groups/invalid-id-123/join')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Invalid group ID');
  });
});

describe('Badge Award Test', () => {
  test('should award badge after 7 consecutive days of checkins', async () => {
    const { user, token } = await createTestUser();
    const habit = await createTestHabit(user._id);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 6; i >= 0; i--) {
      const checkinDate = new Date(today);
      checkinDate.setDate(today.getDate() - i);
      
      await request(app)
        .post('/api/checkins')
        .set('Authorization', `Bearer ${token}`)
        .send({
          habitId: habit._id.toString(),
          date: checkinDate.toISOString(),
          note: `Day ${7 - i}`
        });
    }

    const updatedUser = await User.findById(user._id).populate('badges');
    
    expect(updatedUser.badges.length).toBeGreaterThan(0);
    
    const badge = updatedUser.badges[0];
    expect(badge.name).toBe('7天连续打卡');
    expect(badge.requirement.type).toBe('streak');
    expect(badge.requirement.value).toBe(7);

    const badgeInDb = await Badge.findOne({ 'requirement.type': 'streak', 'requirement.value': 7 });
    expect(badgeInDb).not.toBeNull();
    expect(badgeInDb.createdAt).toBeDefined();

    const checkins = await Checkin.find({ user: user._id }).sort({ date: 1 });
    expect(checkins.length).toBe(7);
  });

  test('should not award badge before 7 consecutive days', async () => {
    const { user, token } = await createTestUser();
    const habit = await createTestHabit(user._id);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 5; i >= 0; i--) {
      const checkinDate = new Date(today);
      checkinDate.setDate(today.getDate() - i);
      
      await request(app)
        .post('/api/checkins')
        .set('Authorization', `Bearer ${token}`)
        .send({
          habitId: habit._id.toString(),
          date: checkinDate.toISOString(),
          note: `Day ${6 - i}`
        });
    }

    const updatedUser = await User.findById(user._id).populate('badges');
    expect(updatedUser.badges.length).toBe(0);

    const checkins = await Checkin.find({ user: user._id });
    expect(checkins.length).toBe(6);
  });

  test('should not award badge if streak is broken', async () => {
    const { user, token } = await createTestUser();
    const habit = await createTestHabit(user._id);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 8; i >= 0; i--) {
      if (i === 4) continue;
      
      const checkinDate = new Date(today);
      checkinDate.setDate(today.getDate() - i);
      
      await request(app)
        .post('/api/checkins')
        .set('Authorization', `Bearer ${token}`)
        .send({
          habitId: habit._id.toString(),
          date: checkinDate.toISOString(),
          note: 'Test checkin'
        });
    }

    const updatedUser = await User.findById(user._id).populate('badges');
    expect(updatedUser.badges.length).toBe(0);
  });
});
