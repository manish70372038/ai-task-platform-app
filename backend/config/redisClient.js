const { createClient } = require('redis');

const REDIS_URL = process.env.REDIS_URL || 'redis://localhost:6379';
const redisClient = createClient({ url: REDIS_URL });
redisClient.on('error', (err) => console.error('Redis Client Error', err));

let isConnected = false;

async function getRedisClient() {
  if (!isConnected) {
    await redisClient.connect();
    isConnected = true;
    console.log('Connected to Redis');
  }
  return redisClient;
}

module.exports = { getRedisClient, TASK_QUEUE_KEY: 'ai_task_queue' };
