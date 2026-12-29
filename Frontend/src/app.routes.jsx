import { useContext } from "react";
import { createBrowserRouter } from "react-router-dom";

import MockInterview from "./features/mock-interview/pages/MockInterview";

import Login from "./features/auth/pages/Login";
import Register from "./features/auth/pages/Register";
import Protected from "./features/auth/components/Protected";
import { AuthContext } from "./features/auth/auth.context";

import Landing from "./features/interview/pages/Landing";
import Home from "./features/interview/pages/Home";
import Interview from "./features/interview/pages/Interview";
import VoiceInterview from "./features/interview/pages/VoiceInterview";

import { InterviewProvider } from "./features/interview/interview.context.jsx";

// Visitors see Landing at once. Logged-in users get Home when the check finishes.
function RootPage() {
    return (
    <InterviewProvider>
      <Home />
    </InterviewProvider>
  );
}

export const router = createBrowserRouter([
  { path: "/", element: <RootPage /> },
  { path: "/login", element: <Login /> },
  { path: "/register", element: <Register /> },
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