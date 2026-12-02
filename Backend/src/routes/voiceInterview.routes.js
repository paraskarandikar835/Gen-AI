
const express = require("express");

const {
  startVoiceInterview,
  submitVoiceAnswer,
  finishVoiceInterview,
} = require("../controllers/voiceInterview.controller");

const { authUser } = require("../middlewares/auth.middleware");

const router = express.Router();

router.post("/start", authUser, startVoiceInterview);

router.post("/answer", authUser, submitVoiceAnswer);

router.post("/:interviewId/finish", authUser, finishVoiceInterview);

module.exports = router;
