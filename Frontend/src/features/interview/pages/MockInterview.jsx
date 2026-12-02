
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {startMockInterview,evaluateMockAnswer,} from "../api/mockInterview.api";

const MockInterview = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const interviewId = location.state?.interviewId;

  const [mockInterviewId, setMockInterviewId] = useState(null);
  const [question, setQuestion] = useState("");
  const [questionIndex, setQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState("");

  const handleStart = async () => {
    try {
      setLoading(true);
      setError("");

      if (!interviewId) {
        throw new Error("Interview report ID is missing. Open this page from your interview report.");
      }

      const data = await startMockInterview(interviewId);

      setMockInterviewId(data.mockInterviewId);
      setQuestion(data.question);
      setTotalQuestions(data.totalQuestions);
      setQuestionIndex(data.currentQuestionIndex);
      setStarted(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to start mock interview"
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!answer.trim()) {
      setError("Please enter your answer.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setFeedback(null);

      const data = await evaluateMockAnswer({
        mockInterviewId,
        questionIndex,
        candidateAnswer: answer,
      });

      setFeedback(data.feedback);
      setAnswer("");

      if (data.status === "completed") {
        setCompleted(true);
      } else if (data.nextQuestion) {
        setQuestion(data.nextQuestion.question);
        setQuestionIndex(data.nextQuestion.questionIndex);
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Failed to evaluate your answer"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="mock-interview-page">
      <h1>AI Mock Interview</h1>
      <p>Practise technical questions and receive AI feedback.</p>

      {error && <p role="alert">{error}</p>}

      {!started && (
        <button onClick={handleStart} disabled={loading}>
          {loading ? "Starting..." : "Start Mock Interview"}
        </button>
      )}

      {started && (
        <section>
          {!completed && (
            <>
              <p>
                Question {questionIndex + 1} of {totalQuestions}
              </p>

              <h2>{question}</h2>

              <form onSubmit={handleSubmit}>
                <textarea
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Write your answer here..."
                  rows={7}
                  disabled={loading || Boolean(feedback)}
                />

                <button
                  type="submit"
                  disabled={loading || Boolean(feedback)}
                >
                  {loading ? "Evaluating..." : "Submit Answer"}
                </button>
              </form>
            </>
          )}

          {feedback && (
            <div className="feedback-card">
              <h2>AI Feedback</h2>

              <h3>Score: {feedback.score}/10</h3>

              <h3>Strengths</h3>
              <ul>
                {feedback.strengths.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>

              <h3>Areas to Improve</h3>
              <ul>
                {feedback.improvements.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>

              <h3>Ideal Answer</h3>
              <p>{feedback.idealAnswer}</p>

              <h3>Interviewer Follow-up</h3>
              <p>{feedback.nextStep}</p>

              {completed ? (
                <h2>Mock Interview Completed!</h2>
              ) : (
                <button
                  onClick={() => setFeedback(null)}
                  disabled={loading}
                >
                  Next Question →
                </button>
              )}
            </div>
          )}

          {completed && (
            <button onClick={() => navigate(-1)}>
              Back to Interview Report
            </button>
          )}
        </section>
      )}
    </main>
  );
};

export default MockInterview;
