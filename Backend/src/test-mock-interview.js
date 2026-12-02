
require("dotenv").config({
  path: require("path").resolve(__dirname, "../.env"),
});

console.log(
  "GOOGLE_API_KEY loaded:",
  Boolean(process.env.GOOGLE_API_KEY)
);

const { evaluateAnswer } = require(
  "./services/mockInterview.service"
);

async function test() {
  try {
    const feedback = await evaluateAnswer({
      question:
        "What is the difference between let, const, and var in JavaScript?",
      intention:
        "Test JavaScript fundamentals and scope",
      candidateAnswer:
        "var is function scoped, while let and const are block scoped. const cannot be reassigned after initialization.",
      jobDescription:
        "MERN Stack Developer with strong JavaScript fundamentals",
    });

    console.log("\nMock interview evaluation:");
    console.dir(feedback, { depth: null });
  } catch (error) {
    console.error("Test failed:", error.message);
    process.exitCode = 1;
  }
}

test();
