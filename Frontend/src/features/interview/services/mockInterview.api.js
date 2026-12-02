import api from "../../../services/api";

export const startMockInterview = async (interviewId) => {
  const response = await api.post(
    `/api/interview/${interviewId}/mock/start`
  );

  return response.data;
};

export const submitMockAnswer = async (
  mockInterviewId,
  questionIndex,
  candidateAnswer
) => {
  const response = await api.post(
    `/api/interview/mock/${mockInterviewId}/answer`,
    {
      questionIndex,
      candidateAnswer,
    }
  );

  return response.data;
};