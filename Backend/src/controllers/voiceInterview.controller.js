
const VoiceInterview = require("../models/voiceInterview.model");

const {
  generateInterviewQuestion,
  evaluateInterviewAnswer,
  generateFinalReport,
} = require("../services/voiceInterview.service");

const startVoiceInterview = async (req, res) => {
  try {
    const {
      role,
      difficulty = "Intermediate",
      totalQuestions = 5,
    } = req.body;

    if (typeof role !== "string" || !role.trim()) {
      return res.status(400).json({ message: "Role is required" });
    }

    if (!["Beginner", "Intermediate", "Advanced"].includes(difficulty)) {
      return res.status(400).json({ message: "Invalid difficulty" });
    }

    const count = Number(totalQuestions);

    if (!Number.isInteger(count) || count < 3 || count > 10) {
      return res.status(400).json({
        message: "Question count must be between 3 and 10",
      });
    }

    const question = await generateInterviewQuestion({
      role: role.trim(),
      difficulty,
      questionNumber: 1,
    });

    const interview = await VoiceInterview.create({
      userId: req.user._id,
      role: role.trim(),
      difficulty,
      totalQuestions: count,
      currentQuestion: question,
    });

    return res.status(201).json({
      message: "Interview started",
      interviewId: interview._id,
      question,
      questionNumber: 1,
      totalQuestions: count,
    });
  } catch (error) {
    console.error("Start voice interview:", error);
    return res.status(500).json({
      message: "Unable to start interview",
    });
  }
};

const submitVoiceAnswer = async (req, res) => {
  try {
    const { interviewId, answer } = req.body;

    if (
      !interviewId ||
      typeof answer !== "string" ||
      !answer.trim()
    ) {
      return res.status(400).json({
        message: "Interview ID and answer are required",
      });
    }

    if (answer.trim().length > 5000) {
      return res.status(400).json({
        message: "Answer cannot exceed 5000 characters",
      });
    }

    const interview = await VoiceInterview.findOne({
      _id: interviewId,
      userId: req.user._id,
    });

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    if (interview.status !== "in-progress") {
      return res.status(400).json({
        message: "Interview already completed",
      });
    }

    if (interview.answers.length >= interview.totalQuestions) {
      return res.status(400).json({
        message: "All questions have already been answered",
      });
    }

    const evaluation = await evaluateInterviewAnswer({
      role: interview.role,
      difficulty: interview.difficulty,
      question: interview.currentQuestion,
      answer: answer.trim(),
    });

    interview.answers.push({
      question: interview.currentQuestion,
      answer: answer.trim(),
      score: evaluation.score,
      feedback: evaluation.feedback,
      strengths: evaluation.strengths,
      improvements: evaluation.improvements,
    });

    const completedCount = interview.answers.length;

    if (completedCount >= interview.totalQuestions) {
      interview.currentQuestion = "";
      await interview.save();

      return res.json({
        completed: true,
        evaluation,
        questionNumber: completedCount,
        totalQuestions: interview.totalQuestions,
      });
    }

    const previousQuestions = interview.answers.map(
      (item) => item.question
    );

    const nextQuestion = await generateInterviewQuestion({
      role: interview.role,
      difficulty: interview.difficulty,
      questionNumber: completedCount + 1,
      previousQuestions,
    });

    interview.currentQuestion = nextQuestion;
    await interview.save();

    return res.json({
      completed: false,
      evaluation,
      nextQuestion,
      questionNumber: completedCount + 1,
      totalQuestions: interview.totalQuestions,
    });
  } catch (error) {
    console.error("Submit voice answer:", error);
    return res.status(500).json({
      message: "Unable to evaluate answer",
    });
  }
};

const finishVoiceInterview = async (req, res) => {
  try {
    const { interviewId } = req.params;

    const interview = await VoiceInterview.findOne({
      _id: interviewId,
      userId: req.user._id,
    });

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    if (interview.answers.length !== interview.totalQuestions) {
      return res.status(400).json({
        message: "Complete all questions first",
      });
    }

    if (interview.finalReport) {
      return res.json({ report: interview.finalReport });
    }

    const report = await generateFinalReport({
      role: interview.role,
      answers: interview.answers,
    });

    interview.finalReport = report;
    interview.status = "completed";

    await interview.save();

    return res.json({
      message: "Interview completed",
      report,
    });
  } catch (error) {
    console.error("Finish voice interview:", error);
    return res.status(500).json({
      message: "Unable to generate final report",
    });
  }
};

module.exports = {
  startVoiceInterview,
  submitVoiceAnswer,
  finishVoiceInterview,
};
