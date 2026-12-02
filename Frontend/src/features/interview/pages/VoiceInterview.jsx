import "../style/VoiceInterview.css";
import { useEffect, useRef, useState } from "react";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const speak = (text) => {
  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "en-IN";
  utterance.rate = 0.95;
  utterance.pitch = 1;

  window.speechSynthesis.speak(utterance);
};

const VoiceInterview = () => {
  const [role, setRole] = useState("Full Stack Developer");
  const [difficulty, setDifficulty] = useState("Intermediate");

  const [interviewId, setInterviewId] = useState(null);
  const [question, setQuestion] = useState("");
  const [questionNumber, setQuestionNumber] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(5);

  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");

  const [listening, setListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [started, setStarted] = useState(false);
  const [completed, setCompleted] = useState(false);

  const [evaluation, setEvaluation] = useState(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  const recognitionRef = useRef(null);

  const speechSupported =
    typeof window !== "undefined" &&
    ("SpeechRecognition" in window ||
      "webkitSpeechRecognition" in window);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const apiRequest = async (path, options = {}) => {
    const response = await fetch(`${API_URL}/api/voice-interview${path}`, {
      ...options,
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Something went wrong");
    }

    return data;
  };

  const startInterview = async () => {
    try {
      setLoading(true);
      setError("");
      setEvaluation(null);
      setReport(null);
      setTranscript("");

      const data = await apiRequest("/start", {
        method: "POST",
        body: JSON.stringify({
          role,
          difficulty,
          totalQuestions: 5,
        }),
      });

      setInterviewId(data.interviewId);
      setQuestion(data.question);
      setQuestionNumber(data.questionNumber);
      setTotalQuestions(data.totalQuestions);

      setStarted(true);
      setCompleted(false);

      speak(data.question);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const startListening = () => {
    if (!speechSupported) {
      setError(
        "Speech recognition is not supported. Please use Google Chrome."
      );
      return;
    }

    setError("");
    setInterimTranscript("");

    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";

      for (
        let i = event.resultIndex;
        i < event.results.length;
        i++
      ) {
        const text = event.results[i][0].transcript;

        if (event.results[i].isFinal) {
          finalText += text + " ";
        } else {
          interimText += text;
        }
      }

      if (finalText) {
        setTranscript((previous) =>
          `${previous} ${finalText}`.trim()
        );
      }

      setInterimTranscript(interimText);
    };

    recognition.onerror = (event) => {
      if (event.error !== "no-speech" && event.error !== "aborted") {
        setError(`Microphone error: ${event.error}`);
      }

      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setError("Could not start microphone. Please try again.");
    }
  };

  const stopListening = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };


const submitAnswer = async () => {
  const finalAnswer = transcript.trim();

  if (!finalAnswer) {
    setError("Please record or type your answer first.");
    return;
  }

  try {
    setLoading(true);
    setError("");
    setEvaluation(null);

    recognitionRef.current?.stop();
    setListening(false);
    window.speechSynthesis.cancel();

    const data = await apiRequest("/answer", {
      method: "POST",
      body: JSON.stringify({
        interviewId,
        answer: finalAnswer,
      }),
    });

    setEvaluation(data.evaluation);
    setTranscript("");
    setInterimTranscript("");

    if (data.completed) {
      const reportData = await apiRequest(
        `/${interviewId}/finish`,
        {
          method: "POST",
        }
      );

      setReport(reportData.report);
      setCompleted(true);
      setQuestion("");
      return;
    }

    setQuestion(data.nextQuestion);
    setQuestionNumber(data.questionNumber);

  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
};


  const continueInterview = () => {
    if (question) speak(question);
  };

  const resetInterview = () => {
    recognitionRef.current?.abort();
    window.speechSynthesis.cancel();

    setInterviewId(null);
    setQuestion("");
    setTranscript("");
    setInterimTranscript("");
    setQuestionNumber(0);
    setEvaluation(null);
    setReport(null);
    setStarted(false);
    setCompleted(false);
    setError("");
  };

  return (
    <div className="voice-interview">
      <div className="voice-header">
        <h1>AI Voice Mock Interview</h1>
        <p>
          Practice real interview questions and receive
          personalized AI feedback.
        </p>
      </div>

      {!started && (
        <div className="voice-setup">
          <h2>Configure Your Interview</h2>

          <label>Target Role</label>
          <input
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="e.g. Backend Developer"
          />

          <label>Difficulty</label>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
          >
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
          </select>

          <button
            onClick={startInterview}
            disabled={loading || !role.trim()}
          >
            {loading ? "Starting..." : "Start Interview"}
          </button>
        </div>
      )}

      {started && !completed && (
        <div className="voice-session">
          <div className="voice-progress">
            Question {questionNumber} of {totalQuestions}
          </div>

          <div className="voice-question">
            <h2>AI Interviewer</h2>
            <p>{question}</p>

            <button
              type="button"
              onClick={continueInterview}
              disabled={loading || listening}
            >
              🔊 Repeat Question
            </button>
          </div>

          <div className="voice-answer">
            <h3>Your Answer</h3>

            <textarea
              rows={6}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Your spoken answer will appear here. You can also type your answer."
              disabled={listening || loading}
            />

            {interimTranscript && (
              <p className="voice-interim">
                Listening: {interimTranscript}
              </p>
            )}

            <div className="voice-actions">
              {!listening ? (
                <button
                  type="button"
                  onClick={startListening}
                  disabled={loading}
                >
                  🎤 Start Recording
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopListening}
                  className="stop-recording"
                >
                  ⏹ Stop Recording
                </button>
              )}

              <button
                type="button"
                onClick={submitAnswer}
                disabled={loading || listening || !transcript.trim()}
              >
                {loading ? "Evaluating..." : "Submit Answer"}
              </button>
            </div>
          </div>

          {evaluation && (
            <div className="voice-feedback">
              <h3>AI Feedback</h3>

              <h2>{evaluation.score}/10</h2>
              <p>{evaluation.feedback}</p>

              <h4>Strengths</h4>
              <ul>
                {evaluation.strengths.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>

              <h4>Areas to Improve</h4>
              <ul>
                {evaluation.improvements.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>

              <h4>Example of a Strong Answer</h4>
              <p>{evaluation.idealAnswer}</p>

              {questionNumber < totalQuestions && (
                <button
                  onClick={continueInterview}
                  disabled={loading}
                >
                  Continue to Next Question
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {completed && report && (
        <div className="voice-report">
          <h2>Interview Completed!</h2>

          <h1>{report.overallScore}/100</h1>
          <h3>{report.performance}</h3>
          <p>{report.summary}</p>

          <h3>Strengths</h3>
          <ul>
            {report.strengths?.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>

          <h3>Weaknesses</h3>
          <ul>
            {report.weaknesses?.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>

          <h3>Recommendations</h3>
          <ul>
            {report.recommendations?.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>

          <h3>Next Steps</h3>
          <ul>
            {report.nextSteps?.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </ul>

          <button onClick={resetInterview}>
            Start Another Interview
          </button>
        </div>
      )}

      {error && (
        <div className="voice-error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
};

export default VoiceInterview;
