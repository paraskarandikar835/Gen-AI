
import axios from "axios";

const mockInterviewApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000",withCredentials: true,});

function getAuthHeaders() {
  const token =
    localStorage.getItem("token") ||
    localStorage.getItem("accessToken");

  return token
    ? { Authorization: `Bearer ${token}` }
    : {};
}

// Get all interview reports
export async function getInterviewReports() {
  const response = await mockInterviewApi.get("/api/interview", {
    headers: getAuthHeaders(),
  });

  return response.data.interviewReports || [];
}

// Start a mock interview
export async function startMockInterview(interviewId) {
  const response = await mockInterviewApi.post(
    `/api/interview/${interviewId}/mock/start`,
    {},
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
}

// Submit an answer and receive AI feedback
export async function evaluateMockAnswer({
  mockInterviewId,
  questionIndex,
  candidateAnswer,
}) {
  const response = await mockInterviewApi.post(
    `/api/interview/mock/${mockInterviewId}/answer`,
    {
      questionIndex,
      candidateAnswer,
    },
    {
      headers: getAuthHeaders(),
    }
  );

  return response.data;
}
