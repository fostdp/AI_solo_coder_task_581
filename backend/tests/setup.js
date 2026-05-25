const mongoose = require('mongoose');

beforeAll(async () => {
  const mongoUri = 'mongodb://localhost:27017/habit_tracker_test';
  await mongoose.connect(mongoUri);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});
