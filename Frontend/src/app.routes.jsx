
import { createBrowserRouter } from "react-router-dom";

import MockInterview from "./features/mock-interview/pages/MockInterview";

import Login from "./features/auth/pages/Login";
import Register from "./features/auth/pages/Register";
import Protected from "./features/auth/components/Protected";

import Home from "./features/interview/pages/Home";
import Interview from "./features/interview/pages/Interview";
import VoiceInterview from "./features/interview/pages/VoiceInterview";

import { InterviewProvider } from "./features/interview/interview.context.jsx";

export const router = createBrowserRouter([
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/register",
    element: <Register />,
  },
  {
    path: "/",
    element: (
      <Protected>
        <InterviewProvider>
          <Home />
        </InterviewProvider>
      </Protected>
    ),
  },
  {
    path: "/interview/:interviewId",
    element: (
      <Protected>
        <InterviewProvider>
          <Interview />
        </InterviewProvider>
      </Protected>
    ),
  },
  {
    path: "/mock-interview",
    element: (
      <Protected>
        <MockInterview />
      </Protected>
    ),
  },
  {
    path: "/voice-interview",
    element: (
      <Protected>
        <VoiceInterview />
      </Protected>
    ),
  },
]);
