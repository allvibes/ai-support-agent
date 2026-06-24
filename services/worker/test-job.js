require("dotenv").config();

const { Queue } = require("bullmq");
const IORedis = require("ioredis");

const connection = new IORedis({
  host: "localhost",
  port: 6379,
  maxRetriesPerRequest: null,
});

const queue = new Queue("ai-jobs", { connection });

async function run() {
  await queue.add("test-job", {
    message: "Hello AI, reply to this test message",
    conversation_id: "conv_test_123",
    message_id: "msg_test_123",
  });

  console.log("✅ Job sent");
  process.exit(0);
}

run();