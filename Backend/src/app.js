const voiceInterviewRouter = require("./routes/voiceInterview.routes");
const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");

const app = express();

app.use(express.json());
app.use(cookieParser());

app.use(
    cors({
        origin: [
            "http://localhost:5173", // Vite React
            "http://localhost:3000", // Create React App
            "https://gen-ai-1-urqw.onrender.com", // Deployed frontend
            "https://resume-analyzer-frontend-bo1y.onrender.com",
            "https://gen-ai-ffut.vercel.app",
        ],
        credentials: true,
    })
);

app.get("/health", (req, res) => res.send("ok"));

// Import routes
const authRouter = require("./routes/auth.routes");
const interviewRouter = require("./routes/interview.routes");

const resumeAssistantRouter = require("./routes/resumeAssistant.routes");

// Register routes
app.use("/api/auth", authRouter);
app.use("/api/interview", interviewRouter);
app.use("/api/resume-assistant", resumeAssistantRouter);
app.use("/api/voice-interview", voiceInterviewRouter);

//  check
app.get("/", (req, res) => {
    res.json({
        message: "Server is working",
    });
});

module.exports = app;
