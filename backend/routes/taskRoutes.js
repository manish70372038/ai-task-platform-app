const express = require('express');
const Task = require('../models/Task');
const authMiddleware = require('../middleware/authMiddleware');
const { getRedisClient, TASK_QUEUE_KEY } = require('../config/redisClient');

const router = express.Router();
router.use(authMiddleware);

router.post('/', async (req, res, next) => {
  try {
    const { title, inputText, operation } = req.body;
    const validOps = ['UPPERCASE', 'LOWERCASE', 'REVERSE', 'WORD_COUNT'];
    if (!title || !inputText || !operation) {
      return res.status(400).json({ error: 'title, inputText and operation are required' });
    }
    if (!validOps.includes(operation)) {
      return res.status(400).json({ error: `operation must be one of ${validOps.join(', ')}` });
    }
    const task = await Task.create({
      user: req.user.id,
      title,
      inputText,
      operation,
      status: 'PENDING',
      logs: [{ message: 'Task created and queued' }]
    });
    const redis = await getRedisClient();
    await redis.lPush(TASK_QUEUE_KEY, task._id.toString());
    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const tasks = await Task.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user.id });
    if (!task) return res.status(404).json({ error: 'Task not found' });
    res.json(task);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
