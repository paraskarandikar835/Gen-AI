
const mongoose = require("mongoose");

const interviewReportModel = require("../models/interviewReport.model");
const mockInterviewModel = require("../models/mockInterview.model");
const { evaluateAnswer } = require("../services/mockInterview.service");

// Start a mock interview
async function startMockInterviewController(req, res) {
  try {
    const { interviewId } = req.params;

    if (!mongoose.isValidObjectId(interviewId)) {
      return res.status(400).json({
        message: "Invalid interview report ID",
      });
    }

    const report = await interviewReportModel.findOne({
      _id: interviewId,
      user: req.user._id,
    });

    if (!report) {
      return res.status(404).json({
        message: "Interview report not found",
      });
    }

    const technicalQuestions = report.technicalQuestions || [];

    if (technicalQuestions.length === 0) {
      return res.status(400).json({
        message: "No technical questions available",
      });
    }

    const mockInterview = await mockInterviewModel.create({
      user: req.user._id,
      interviewReport: report._id,
      questions: technicalQuestions.map((item) => ({
        question: item.question,
        intention: item.intention || "",
      })),
    });

    return res.status(201).json({
      message: "Mock interview started successfully",
      mockInterviewId: mockInterview._id,
      totalQuestions: mockInterview.questions.length,
      currentQuestionIndex: 0,
      question: mockInterview.questions[0].question,
      status: mockInterview.status,
    });
  } catch (error) {
    console.error("Start Mock Interview Error:", error);

    return res.status(500).json({
      message: "Failed to start mock interview",
    });
  }
}

// Evaluate and save an answer
async function evaluateMockAnswerController(req, res) {
  try {
    const { mockInterviewId } = req.params;
    const { questionIndex, candidateAnswer } = req.body;

    if (!mongoose.isValidObjectId(mockInterviewId)) {
      return res.status(400).json({
        message: "Invalid mock interview ID",
      });
    }

    if (!Number.isInteger(questionIndex) || questionIndex < 0) {
      return res.status(400).json({
        message: "A valid question index is required",
      });
    }

    if (
      typeof candidateAnswer !== "string" ||
      !candidateAnswer.trim()
    ) {
      return res.status(400).json({
        message: "Candidate answer is required",
      });
    }

    const mockInterview = await mockInterviewModel.findOne({
      _id: mockInterviewId,
      user: req.user._id,
    });

    if (!mockInterview) {
      return res.status(404).json({
        message: "Mock interview session not found",
      });
    }

    if (mockInterview.status === "completed") {
      return res.status(400).json({
        message: "This mock interview is already completed",
      });
    }

    if (questionIndex !== mockInterview.currentQuestionIndex) {
      return res.status(409).json({
        message: "This is not the current interview question",
        currentQuestionIndex: mockInterview.currentQuestionIndex,
      });
    }

    const currentQuestion = mockInterview.questions[questionIndex];

    if (!currentQuestion) {
      return res.status(400).json({
        message: "Interview question not found",
      });
    }

    if (currentQuestion.answered) {
      return res.status(409).json({
        message: "This question has already been answered",
      });
    }

    // Get the original report for job description context
    const report = await interviewReportModel.findOne({
      _id: mockInterview.interviewReport,
      user: req.user._id,
    });

    if (!report) {
      return res.status(404).json({
        message: "Original interview report not found",
      });
    }

    // Evaluate answer using Gemini
    const feedback = await evaluateAnswer({
      question: currentQuestion.question,
      intention: currentQuestion.intention || "",
      candidateAnswer: candidateAnswer.trim(),
      jobDescription: report.jobDescription || "",
    });

    // Save candidate answer and AI feedback
    currentQuestion.candidateAnswer = candidateAnswer.trim();
    currentQuestion.feedback = feedback;
    currentQuestion.answered = true;

    // Calculate next question index
    const nextIndex = questionIndex + 1;
    const isCompleted = nextIndex >= mockInterview.questions.length;

    mockInterview.currentQuestionIndex = nextIndex;

    if (isCompleted) {
      mockInterview.status = "completed";
    }

    // Calculate average score across answered questions
    const answeredQuestions = mockInterview.questions.filter(
      (item) => item.answered
    );

    const total = answeredQuestions.reduce(
      (sum, item) => sum + (item.feedback?.score || 0),
      0
    );

    mockInterview.totalScore =
      answeredQuestions.length > 0
        ? Number((total / answeredQuestions.length).toFixed(2))
        : 0;

    await mockInterview.save();

    return res.status(200).json({
      message: "Answer evaluated and saved successfully",
      questionIndex,
      feedback,
      nextQuestion: isCompleted
        ? null
        : {
            questionIndex: nextIndex,
            question: mockInterview.questions[nextIndex].question,
          },
      currentQuestionIndex: nextIndex,
      totalQuestions: mockInterview.questions.length,
      totalScore: mockInterview.totalScore,
      status: mockInterview.status,
    });
  } catch (error) {
    console.error("Mock Interview Evaluation Error:", error);

    return res.status(error.statusCode || 500).json({
      message:
        error.statusCode === 503
          ? error.message
          : "Failed to evaluate interview answer",
    });
  }
}

module.exports = {
  startMockInterviewController,
  evaluateMockAnswerController,
};
