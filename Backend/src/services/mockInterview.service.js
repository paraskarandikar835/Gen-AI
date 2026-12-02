
require("dotenv").config({
  path: require("path").resolve(__dirname, "../../.env"),
});

const { GoogleGenAI } = require("@google/genai");
const { z } = require("zod");


const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
    })
  : null;

const MODEL_NAME =
  process.env.GEMINI_MODEL || "gemini-3.6-flash";

// Validate Gemini feedback
const answerFeedbackSchema = z.object({
  score: z.number().min(0).max(10),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  idealAnswer: z.string(),
  nextStep: z.string(),
});

// Gemini structured response schema
const responseSchema = {
  type: "OBJECT",
  properties: {
    score: { type: "NUMBER" },
    strengths: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    improvements: {
      type: "ARRAY",
      items: { type: "STRING" },
    },
    idealAnswer: { type: "STRING" },
    nextStep: { type: "STRING" },
  },
  required: [
    "score",
    "strengths",
    "improvements",
    "idealAnswer",
    "nextStep",
  ],
};

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableError(error) {
  const details = [
    error?.status,
    error?.code,
    error?.message,
    error?.error?.status,
    error?.error?.message,
  ]
    .filter(Boolean)
    .join(" ")
    .toUpperCase();

  return (
    details.includes("503") ||
    details.includes("UNAVAILABLE") ||
    details.includes("429") ||
    details.includes("RESOURCE_EXHAUSTED") ||
    details.includes("500") ||
    details.includes("INTERNAL")
  );
}

// Generate evaluation using Gemini
async function generateEvaluation(prompt) {
  if (!ai) {
    const error = new Error(
      "GEMINI_API_KEY is missing in Backend/.env"
    );
    error.statusCode = 500;
    throw error;
  }

  let lastError;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      console.log(
        `Gemini evaluation attempt ${attempt}, model: ${MODEL_NAME}`
      );

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema,
        },
      });

      if (!response.text) {
        throw new Error("Gemini returned an empty response");
      }

      console.log("Gemini evaluation generated successfully");

      return response.text;
    } catch (error) {
      lastError = error;

      console.error("Gemini API Error:", {
        message: error.message,
        status: error.status,
        code: error.code,
        details: error.error,
      });

      if (!isRetryableError(error) || attempt === 3) {
        break;
      }

      console.warn(
        `Gemini failed on attempt ${attempt}. Retrying...`
      );

      await sleep(attempt * 2000);
    }
  }

  const finalError = new Error(
    lastError?.message || "Gemini evaluation failed"
  );

  finalError.statusCode =
    Number(lastError?.status) ||
    Number(lastError?.statusCode) ||
    (isRetryableError(lastError) ? 503 : 500);

  console.error("Final Gemini evaluation failure:", lastError);

  throw finalError;
}

// Evaluate candidate answer
async function evaluateAnswer({
  question,
  intention,
  candidateAnswer,
  jobDescription,
}) {
  if (
    typeof question !== "string" ||
    !question.trim() ||
    typeof candidateAnswer !== "string" ||
    !candidateAnswer.trim()
  ) {
    const error = new Error(
      "Question and candidate answer are required"
    );
    error.statusCode = 400;
    throw error;
  }

  const prompt = `
You are an experienced technical interviewer.

Evaluate the candidate's answer fairly and objectively.

Question:
${question}

Assessment goal:
${intention || "Technical understanding"}

Job description:
${jobDescription || "Not provided"}

Candidate's answer:
${candidateAnswer}

Return one JSON object with these fields:
{
  "score": 7,
  "strengths": ["A specific strength"],
  "improvements": ["A specific improvement"],
  "idealAnswer": "A clear example of a strong answer",
  "nextStep": "One useful follow-up question"
}

Rules:
- Score must be a number from 0 to 10.
- Evaluate only the answer provided.
- Do not invent experience or achievements.
- Explain strengths and improvements specifically.
- Make the ideal answer relevant to the question.
- Keep feedback useful and concise.
- Return valid JSON matching the required schema.
`;

  const responseText = await generateEvaluation(prompt);

  let result;

  try {
    result = JSON.parse(responseText);
  } catch {
    const error = new Error("AI returned invalid JSON");
    error.statusCode = 502;
    throw error;
  }

  const validation = answerFeedbackSchema.safeParse(result);

  if (!validation.success) {
    console.error(
      "Invalid evaluation response:",
      validation.error.flatten()
    );

    const error = new Error(
      "AI returned an invalid evaluation format"
    );
    error.statusCode = 502; 

    throw error;
  }

  return validation.data;
}

module.exports = {
  evaluateAnswer,
};
