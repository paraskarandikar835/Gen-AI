const { GoogleGenAI } = require("@google/genai");

if (!process.env.GEMINI_API_KEY) {
  throw new Error("GEMINI_API_KEY is missing from environment variables");
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    timeout: 120_000,
    retryOptions: {
      attempts: 3,
      initialDelay: 1000,
      maxDelay: 10_000,
      expBase: 2,
      jitter: 1,
    },
  },
});

module.exports = ai;