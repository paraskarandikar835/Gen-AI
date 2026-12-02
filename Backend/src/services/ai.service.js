

require("dotenv").config({
  path: require("path").resolve(__dirname, "../../.env"),
});

const { GoogleGenAI } = require("@google/genai");
const Groq = require("groq-sdk");
const { z } = require("zod");
const puppeteer = require("puppeteer");

// AI setup

const geminiApiKey =
  process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;

const groqApiKey = process.env.GROQ_API_KEY;

const ai = geminiApiKey
  ? new GoogleGenAI({ apiKey: geminiApiKey })
  : null;

const groq = groqApiKey
  ? new Groq({ apiKey: groqApiKey })
  : null;

const GEMINI_MODEL =
  process.env.GEMINI_MODEL || "gemini-1.5-flash";

const GROQ_MODEL =
  process.env.GROQ_MODEL || "openai/gpt-oss-20b";

const RETRYABLE_STATUSES = [
  408, 429, 500, 502, 503, 504,
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getErrorStatus(error) {
  const status = Number(
    error?.status ??
    error?.code ??
    error?.error?.code
  );

  return Number.isFinite(status) ? status : null;
}

// JSON parsing

function parseJsonResponse(text) {
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("AI returned an empty response.");
  }

  // Remove Markdown fences.
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  try {
    return JSON.parse(cleaned);
  } catch {
    throw new Error(
      "AI returned invalid JSON. Please try again."
    );
  }
}

// Gemini retries

async function generateWithGemini(prompt, retries = 3) {
  if (!ai) {
    throw new Error("Gemini API key is not configured.");
  }

  let lastError;

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      console.log(
        `Gemini attempt ${attempt}/${retries} using ${GEMINI_MODEL}`
      );

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      if (!response.text) {
        throw new Error("Gemini returned an empty response.");
      }

      return response.text;
    } catch (error) {
      lastError = error;

      const status = getErrorStatus(error);

      console.error(
        `Gemini attempt ${attempt} failed. Status: ${status}.`,
        error.message
      );

      if (
        !RETRYABLE_STATUSES.includes(status) ||
        attempt === retries
      ) {
        throw lastError;
      }

      const delay = Math.min(
        1000 * 2 ** (attempt - 1),
        5000
      );

      console.log(
        `Retrying Gemini in ${Math.ceil(delay / 1000)} seconds...`
      );

      await sleep(delay);
    }
  }

  throw lastError;
}

// Groq fallback

async function generateWithGroq(prompt) {
  if (!groq) {
    throw new Error(
      "Groq fallback is unavailable. Configure GROQ_API_KEY in Backend/.env."
    );
  }

  console.log(
    `Using Groq fallback with model ${GROQ_MODEL}`
  );

  const completion = await groq.chat.completions.create({
    model: GROQ_MODEL,
    messages: [
      {
        role: "system",
        content:
          "You are an expert career coach. Follow the user's instructions and return valid JSON only. Do not use Markdown code fences.",
      },
      {
        role: "user",
        content: prompt,
      },
    ],
    response_format: {
      type: "json_object",
    },
    temperature: 0.3,
  });

  const content = completion.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("Groq returned an empty response.");
  }

  return content;
}

// Provider fallback

async function generateJsonWithFallback(prompt) {
  // Use Groq if Gemini is unavailable.
  if (!ai) {
    console.warn(
      "Gemini API key is missing. Trying Groq directly."
    );

    return parseJsonResponse(
      await generateWithGroq(prompt)
    );
  }

  try {
    const responseText = await generateWithGemini(prompt);

    return parseJsonResponse(responseText);
  } catch (geminiError) {
    const status = getErrorStatus(geminiError);

    // Switch providers only for temporary failures.
    if (!RETRYABLE_STATUSES.includes(status)) {
      throw geminiError;
    }

    console.warn(
      `Gemini failed with status ${status}. Switching to Groq...`
    );

    if (!groq) {
      console.error(
        "Groq fallback cannot run because GROQ_API_KEY is missing."
      );

      throw geminiError;
    }

    // Surface Groq errors if fallback fails.
    const groqText = await generateWithGroq(prompt);

    return parseJsonResponse(groqText);
  }
}

// Report schema

const interviewReportSchema = z.object({
  title: z.string(),

  matchScore: z.number().min(0).max(100),

  technicalQuestions: z.array(
    z.object({
      question: z.string(),
      intention: z.string(),
      answer: z.string(),
    })
  ).length(5),

  behavioralQuestions: z.array(
    z.object({
      question: z.string(),
      intention: z.string(),
      answer: z.string(),
    })
  ).length(4),

  skillGaps: z.array(
    z.object({
      skill: z.string(),
      severity: z.enum(["low", "medium", "high"]),
    })
  ).min(3).max(5),

  preparationPlan: z.array(
    z.object({
      day: z.number(),
      focus: z.string(),
      tasks: z.array(z.string()),
    })
  ).length(5),
});

// Report generation

async function generateInterviewReport({
  resume,
  selfDescription,
  jobDescription,
}) {
  try {
    if (!resume || !jobDescription) {
      throw new Error(
        "Resume and job description are required."
      );
    }

    console.log("Generating interview report...");

    const prompt = `
You are an expert technical interviewer and career coach.

Generate a personalized interview preparation report.

Return valid JSON only, with no Markdown.

Use exactly this structure:

{
  "title": "string",
  "matchScore": 85,
  "technicalQuestions": [
    {
      "question": "string",
      "intention": "string",
      "answer": "string"
    }
  ],
  "behavioralQuestions": [
    {
      "question": "string",
      "intention": "string",
      "answer": "string"
    }
  ],
  "skillGaps": [
    {
      "skill": "string",
      "severity": "low"
    }
  ],
  "preparationPlan": [
    {
      "day": 1,
      "focus": "string",
      "tasks": ["string"]
    }
  ]
}

Requirements:
- Generate exactly 5 technical questions.
- Generate exactly 4 behavioral questions.
- Generate 3 to 5 skill gaps.
- Generate exactly 5 preparation-plan entries, covering days 1 to 5.
- Each question must have a useful intention and sample answer.
- matchScore must be between 0 and 100.
- severity must be low, medium, or high.
- Do not invent candidate experience, qualifications, or achievements.
- Base the report on the supplied resume and job description.

Candidate Resume:
${resume}

Candidate Self Description:
${selfDescription || "Not provided"}

Target Job Description:
${jobDescription}

Return only the JSON object.
`;

    const parsedData =
      await generateJsonWithFallback(prompt);

    const validation =
      interviewReportSchema.safeParse(parsedData);

    if (!validation.success) {
      console.error(
        "Interview report validation failed:",
        validation.error.format()
      );

      throw new Error(
        "AI returned a report with an invalid structure. Please try again."
      );
    }

    console.log("Interview report generated and validated.");

    return validation.data;
  } catch (error) {
    console.error(
      "Error generating interview report:",
      error.message
    );

    throw error;
  }
}

// PDF generation

async function generatePdfFromHtml(htmlContent) {
  let browser;

  try {
    browser = await puppeteer.launch({
      headless: true,
    });

    const page = await browser.newPage();

    await page.setContent(htmlContent, {
      waitUntil: "networkidle0",
    });

    return await page.pdf({
      format: "A4",
      printBackground: true,
      margin: {
        top: "20mm",
        bottom: "20mm",
        left: "15mm",
        right: "15mm",
      },
    });
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// Resume PDF

async function generateResumePdf({
  resume,
  selfDescription,
  jobDescription,
}) {
  try {
    if (!resume || !jobDescription) {
      throw new Error(
        "Resume and job description are required."
      );
    }

    console.log("Generating tailored resume PDF...");

    const prompt = `
You are an expert resume writer.

Create a professional, ATS-friendly HTML resume tailored to the target job.

Return a valid JSON object only:
{
  "html": "<html>...</html>"
}

Requirements:
- Create a simple, professional design.
- Aim for 1-2 A4 pages.
- Use semantic HTML and readable formatting.
- Use inline CSS for styling.
- Preserve the candidate's real qualifications and experience.
- Never invent employment, education, projects, skills, or achievements.
- Improve wording without changing facts.
- Escape quotation marks correctly so the result is valid JSON.
- Return the complete HTML document in the "html" field.

Candidate Resume:
${resume}

Candidate Self Description:
${selfDescription || "Not provided"}

Target Job Description:
${jobDescription}

Return only the JSON object.
`;

    const result =
      await generateJsonWithFallback(prompt);

    if (
      typeof result.html !== "string" ||
      !result.html.trim()
    ) {
      throw new Error(
        "AI did not return valid resume HTML."
      );
    }

    return await generatePdfFromHtml(result.html);
  } catch (error) {
    console.error(
      "Error generating resume PDF:",
      error.message
    );

    throw error;
  }
}

// Exports

module.exports = {
  generateInterviewReport,
  generateResumePdf,
};
