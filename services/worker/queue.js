const { Queue } = require("bullmq");
const IORedis = require("ioredis");

const connection = new IORedis({
  host: "localhost",
  port: 6379,
  maxRetriesPerRequest: null,
});

const aiQueue = new Queue("ai-jobs", {
  connection,
});

module.exports = { aiQueue, connection };