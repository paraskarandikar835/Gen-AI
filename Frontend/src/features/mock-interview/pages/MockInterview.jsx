import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

import {
  getInterviewReports,
  startMockInterview,
  evaluateMockAnswer,
} from "../api/mockInterview.api";

import "./MockInterview.css";

export default function MockInterview() {
  // Report and interview state
  const [reports, setReports] = useState([]);
  const [interviewId, setInterviewId] = useState("");
  const [mockInterviewId, setMockInterviewId] = useState("");

  // Question state
  const [questionIndex, setQuestionIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [candidateAnswer, setCandidateAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [pendingNextQuestionIndex, setPendingNextQuestionIndex] =
    useState(null);

  // Session state
  const [sessionStarted, setSessionStarted] = useState(false);
  const [completed, setCompleted] = useState(false);

  // Loading and error state
  const [loadingReports, setLoadingReports] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const location = useLocation();
  const passedInterviewId = location.state?.interviewId;

  // Load interview reports
  useEffect(() => {
    let active = true;

    async function loadReports() {
      try {
        setLoadingReports(true);
        setError("");

        const data = await getInterviewReports();

        if (!active) return;

        setReports(data);

        if (data.length > 0) {
          const matchingReport = data.find(
            (report) => report._id === passedInterviewId,
          );

          setInterviewId(matchingReport?._id || data[0]._id);
        }
      } catch (err) {
        if (!active) return;

        setError(
          err.response?.data?.message ||
          "Could not load interview reports. Please log in again.",
        );
      } finally {
        if (active) {
          setLoadingReports(false);
        }
      }
    }

    loadReports();

    return () => {
      active = false;
    };
  }, []);

  // Get selected report
  const selectedReport = reports.find((report) => report._id === interviewId);

  // Get technical questions from selected report
  const questions = Array.isArray(selectedReport?.technicalQuestions)
    ? selectedReport.technicalQuestions
    : [];

  const currentQuestion = questions[questionIndex];

  const questionText =
    typeof currentQuestion?.question === "string"
      ? currentQuestion.question
      : "";

  // Feedback score
  const score = Number(feedback?.score ?? 0);
  const safeScore = Math.max(0, Math.min(10, score));

  const scoreColor =
    safeScore >= 8 ? "excellent" : safeScore >= 5 ? "average" : "needs-work";

  // Reset session when report changes
  function handleReportChange(event) {
    setInterviewId(event.target.value);

    setMockInterviewId("");
    setSessionStarted(false);
    setCompleted(false);

    setQuestionIndex(0);
    setTotalQuestions(0);
    setCandidateAnswer("");
    setFeedback(null);
    setPendingNextQuestionIndex(null);
    setError("");
  }

  // Start mock interview
  async function handleStartInterview() {
    if (!interviewId) {
      setError("Please select an interview report.");
      return;
    }

    if (questions.length === 0) {
      setError("This report has no technical questions to practise.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const result = await startMockInterview(interviewId);

      if (!result?.mockInterviewId || !result?.question) {
        throw new Error(
          "The server did not return a valid mock interview session.",
        );
      }

      setMockInterviewId(result.mockInterviewId);
      setQuestionIndex(result.currentQuestionIndex ?? 0);
      setTotalQuestions(result.totalQuestions ?? questions.length);

      setCandidateAnswer("");
      setFeedback(null);
      setPendingNextQuestionIndex(null);
      setCompleted(false);
      setSessionStarted(true);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Could not start mock interview.",
      );
    } finally {
      setLoading(false);
    }
  }

  // Submit candidate answer
  async function handleSubmit(event) {
    event.preventDefault();

    setError("");

    if (!sessionStarted || !mockInterviewId) {
      setError("Please start the mock interview first.");
      return;
    }

    if (!candidateAnswer.trim()) {
      setError("Write your answer before submitting.");
      return;
    }

    if (feedback) {
      setError("Continue to the next question before submitting again.");
      return;
    }

    try {
      setLoading(true);

      const result = await evaluateMockAnswer({
        mockInterviewId,
        questionIndex,
        candidateAnswer: candidateAnswer.trim(),
      });

      if (!result?.feedback) {
        throw new Error("The server did not return evaluation feedback.");
      }

      // Display Gemini feedback
      setFeedback(result.feedback);
      setCandidateAnswer("");

      // Store the next question index.
      // We advance only when the user clicks Continue.
      if (result.status === "completed") {
        setCompleted(true);
        setPendingNextQuestionIndex(null);
      } else if (result.nextQuestion) {
        setPendingNextQuestionIndex(result.nextQuestion.questionIndex);
      } else {
        throw new Error("The server did not return the next question.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        "Could not evaluate your answer. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  }

  // Move to next question after reviewing feedback
  function handleNextQuestion() {
    if (pendingNextQuestionIndex === null) return;

    setQuestionIndex(pendingNextQuestionIndex);
    setPendingNextQuestionIndex(null);
    setCandidateAnswer("");
    setFeedback(null);
    setError("");
  }

  return (
    <main className="mock-page">
      <div className="mock-container">
        {/* HEADER */}
        <header className="mock-header">
          <div className="mock-brand">
            <div className="mock-brand-icon">AI</div>
            <span>Interview Coach</span>
          </div>

          <div className="mock-status">
            <span className="mock-status-dot" />
            AI evaluation
          </div>
        </header>

        {/* HERO */}
        <section className="mock-hero">
          <div className="mock-eyebrow">
            <span>✦</span> PRACTICE • IMPROVE • SUCCEED
          </div>

          <h1>
            Your next interview,
            <br />
            <span>your best performance.</span>
          </h1>

          <p>
            Practise technical interview questions, receive personalized AI
            feedback, and build confidence one answer at a time.
          </p>
        </section>

        {/* MAIN LAYOUT */}
        <div className="mock-layout">
          {/* LEFT: PRACTICE PANEL */}
          <section className="mock-card mock-practice">
            <div className="mock-card-heading">
              <div>
                <span className="mock-step-label">YOUR SESSION</span>

                <h2>Mock interview</h2>
              </div>

              <div className="mock-question-count">
                {sessionStarted
                  ? completed
                    ? totalQuestions
                    : questionIndex + 1
                  : 1}

                <span> / {totalQuestions || questions.length}</span>
              </div>
            </div>

            {/* PROGRESS BAR */}
            <div className="mock-progress">
              <div
                className="mock-progress-fill"
                style={{
                  width: `${totalQuestions > 0 && sessionStarted
                      ? completed
                        ? 100
                        : ((questionIndex + 1) / totalQuestions) * 100
                      : 0
                    }%`,
                }}
              />
            </div>

            {/* LOADING REPORTS */}
            {loadingReports ? (
              <div className="mock-loading-state">
                <span className="mock-large-spinner" />
                <h3>Loading your reports</h3>
                <p>Fetching your saved interview reports...</p>
              </div>
            ) : reports.length === 0 ? (
              <div className="mock-empty-state">
                <div className="mock-empty-icon">✦</div>

                <h3>No interview reports found</h3>

                <p>
                  Generate an interview report first using your Resume Analyzer.
                  Then return here to practise its technical questions.
                </p>

                <button
                  type="button"
                  className="mock-secondary-button"
                  onClick={() => window.location.reload()}
                >
                  Refresh reports
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                {/* REPORT SELECTOR */}
                <div className="mock-field">
                  <label htmlFor="interviewId">Select interview report</label>

                  <select
                    id="interviewId"
                    value={interviewId}
                    onChange={handleReportChange}
                    disabled={loading || sessionStarted}
                  >
                    {reports.map((report) => (
                      <option key={report._id} value={report._id}>
                        {report.title ||
                          report.jobTitle ||
                          report.role ||
                          `Interview report ${report._id.slice(-6)}`}
                      </option>
                    ))}
                  </select>

                  <span className="mock-field-hint">
                    Your report ID is selected automatically.
                  </span>
                </div>

                {questions.length > 0 ? (
                  <>
                    {/* QUESTION SELECTOR */}
                    <div className="mock-field">
                      <label htmlFor="questionIndex">Select question</label>

                      <select
                        id="questionIndex"
                        value={questionIndex}
                        onChange={(event) => {
                          setQuestionIndex(Number(event.target.value));
                          setCandidateAnswer("");
                          setFeedback(null);
                          setPendingNextQuestionIndex(null);
                          setError("");
                        }}
                        disabled={loading || sessionStarted}
                      >
                        {questions.map((question, index) => (
                          <option key={index} value={index}>
                            Question {index + 1}
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* QUESTION CARD */}
                    <div className="mock-question-panel">
                      <div className="mock-question-icon">Q</div>

                      <div>
                        <span className="mock-step-label">
                          QUESTION {questionIndex + 1}
                        </span>

                        <p>
                          {questionText || "The selected question has no text."}
                        </p>

                        {currentQuestion?.intention && (
                          <span className="mock-field-hint">
                            Focus: {currentQuestion.intention}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* START INTERVIEW */}
                    {!sessionStarted && (
                      <button
                        type="button"
                        className="mock-submit"
                        onClick={handleStartInterview}
                        disabled={loading}
                      >
                        {loading ? (
                          <>
                            <span className="mock-spinner" />
                            Starting interview...
                          </>
                        ) : (
                          <>
                            Start Mock Interview
                            <span aria-hidden="true">↗</span>
                          </>
                        )}
                      </button>
                    )}

                    {/* ACTIVE INTERVIEW */}
                    {sessionStarted && !completed && (
                      <>
                        {/* ANSWER INPUT */}
                        <div className="mock-field">
                          <div className="mock-answer-label">
                            <label htmlFor="candidateAnswer">Your answer</label>

                            <span>
                              {candidateAnswer.trim().length} characters
                            </span>
                          </div>

                          <textarea
                            id="candidateAnswer"
                            value={candidateAnswer}
                            onChange={(event) =>
                              setCandidateAnswer(event.target.value)
                            }
                            placeholder="Explain your approach, describe the key concepts, and give an example where useful..."
                            rows={8}
                            required
                            disabled={loading || Boolean(feedback) || completed}
                          />

                          <span className="mock-field-hint">
                            Answer the displayed question directly for the most
                            useful feedback.
                          </span>
                        </div>

                        {/* ERROR */}
                        {error && (
                          <div className="mock-error" role="alert">
                            <span>!</span>
                            {error}
                          </div>
                        )}

                        {/* SUBMIT */}
                        <button
                          className="mock-submit"
                          type="submit"
                          disabled={
                            loading ||
                            Boolean(feedback) ||
                            !candidateAnswer.trim()
                          }
                        >
                          {loading ? (
                            <>
                              <span className="mock-spinner" />
                              Evaluating your answer...
                            </>
                          ) : (
                            <>
                              Evaluate my answer
                              <span aria-hidden="true">↗</span>
                            </>
                          )}
                        </button>

                        <p className="mock-privacy-note">
                          ✦ AI-powered feedback to help you improve
                        </p>
                      </>
                    )}

                    {/* SESSION COMPLETED */}
                    {completed && (
                      <div className="mock-empty-state">
                        <div className="mock-empty-icon">✓</div>
                        <h3>Mock Interview Completed!</h3>
                        <p>
                          You have answered all {totalQuestions} questions.
                          Review your feedback to understand your performance.
                        </p>
                      </div>
                    )}

                    {/* ERROR BEFORE SESSION START */}
                    {!sessionStarted && error && (
                      <div className="mock-error" role="alert">
                        <span>!</span>
                        {error}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="mock-empty-state">
                    <h3>No technical questions available</h3>
                    <p>
                      The selected report does not contain any technical
                      questions. Generate a report with technical questions
                      before practising.
                    </p>
                  </div>
                )}
              </form>
            )}
          </section>

          {/* RIGHT: FEEDBACK PANEL */}
          <aside className="mock-card mock-feedback">
            <div className="mock-card-heading">
              <div>
                <span className="mock-step-label">YOUR PERFORMANCE</span>
                <h2>AI feedback</h2>
              </div>

              <div className="mock-feedback-icon">✦</div>
            </div>

            {/* EMPTY FEEDBACK */}
            {!feedback && !loading && (
              <div className="mock-empty-state">
                <div className="mock-empty-icon">
                  <svg
                    width="42"
                    height="42"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3z" />
                    <path d="M19 14l1.1 2.1L22 17l-1.9 1L19 20l-1-2-2-1 2-.9L19 14z" />
                  </svg>
                </div>

                <h3>Your feedback appears here</h3>

                <p>
                  Submit an answer to receive your score, strengths, improvement
                  suggestions, and a model answer.
                </p>

                <div className="mock-benefit">
                  <span>01</span>
                  <div>
                    <strong>Understand your strengths</strong>
                    <p>See what you explained well.</p>
                  </div>
                </div>

                <div className="mock-benefit">
                  <span>02</span>
                  <div>
                    <strong>Find gaps in your answer</strong>
                    <p>Discover what you missed.</p>
                  </div>
                </div>

                <div className="mock-benefit">
                  <span>03</span>
                  <div>
                    <strong>Learn a better approach</strong>
                    <p>Review a suggested answer.</p>
                  </div>
                </div>
              </div>
            )}

            {/* AI LOADING */}
            {loading && (
              <div className="mock-loading-state" aria-live="polite">
                <span className="mock-large-spinner" />
                <h3>Analyzing your answer</h3>
                <p>
                  AI is reviewing your response and preparing personalized
                  feedback. This may take a few seconds.
                </p>
              </div>
            )}

            {/* FEEDBACK RESULTS */}
            {feedback && !loading && (
              <div className="mock-results" aria-live="polite">
                {/* SCORE */}
                <div className={`mock-score-panel ${scoreColor}`}>
                  <div>
                    <span className="mock-step-label">YOUR SCORE</span>

                    <div className="mock-score">
                      {feedback.score}
                      <span>/10</span>
                    </div>
                  </div>

                  <div className="mock-score-ring">
                    <svg
                      viewBox="0 0 80 80"
                      role="img"
                      aria-label={`Score ${safeScore} out of 10`}
                    >
                      <circle
                        className="mock-score-track"
                        cx="40"
                        cy="40"
                        r="31"
                      />

                      <circle
                        className="mock-score-value"
                        cx="40"
                        cy="40"
                        r="31"
                        strokeDasharray={`${(safeScore / 10) * 195} 195`}
                      />
                    </svg>

                    <span>{Math.round((safeScore / 10) * 100)}%</span>
                  </div>
                </div>

                {/* STRENGTHS */}
                <FeedbackList
                  title="Strengths"
                  items={feedback.strengths}
                  type="strength"
                  fallback="No strengths were provided."
                />

                {/* IMPROVEMENTS */}
                <FeedbackList
                  title="Areas to improve"
                  items={feedback.improvements}
                  type="improvement"
                  fallback="No improvement suggestions were provided."
                />

                {/* IDEAL ANSWER */}
                <div className="mock-feedback-section">
                  <h3>
                    <span className="mock-section-symbol">✦</span>
                    Suggested answer
                  </h3>

                  <p className="mock-ideal-answer">
                    {feedback.idealAnswer ||
                      "No suggested answer was provided."}
                  </p>
                </div>

                {/* NEXT STEP */}
                <div className="mock-next-step">
                  <span className="mock-next-icon">↗</span>

                  <div>
                    <h3>What to study next</h3>

                    <p>
                      {feedback.nextStep ||
                        "Review the question and practise explaining your answer."}
                    </p>
                  </div>
                </div>

                {/* CONTINUE */}
                {completed ? (
                  <div className="mock-empty-state">
                    <h3>Congratulations!</h3>
                    <p>You have completed your mock interview.</p>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="mock-secondary-button"
                    onClick={handleNextQuestion}
                    disabled={pendingNextQuestionIndex === null}
                  >
                    Continue to Next Question →
                  </button>
                )}
              </div>
            )}
          </aside>
        </div>

        {/* FOOTER */}
        <footer className="mock-footer">
          <span>Interview Coach</span>
          <span>Practice with purpose. Improve with every answer.</span>
        </footer>
      </div>
    </main>
  );
}

// REUSABLE FEEDBACK LIST
function FeedbackList({ title, items, type, fallback }) {
  const list = Array.isArray(items) ? items : [];

  return (
    <div className="mock-feedback-section">
      <h3>
        <span className={`mock-list-symbol ${type}`}>
          {type === "strength" ? "✓" : "↗"}
        </span>
        {title}
      </h3>

      {list.length > 0 ? (
        <ul className="mock-feedback-list">
          {list.map((item, index) => (
            <li key={`${type}-${index}`}>{item}</li>
          ))}
        </ul>
      ) : (
        <p className="mock-fallback">{fallback}</p>
      )}
    </div>
  );
}
