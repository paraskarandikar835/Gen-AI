
const express = require("express");
const authMiddleware = require("../middlewares/auth.middleware");
const {
    indexResumeController,
} = require("../controllers/resumeAssistant.controller");

const router = express.Router();

router.post(
    "/index",
    authMiddleware.authUser,
    indexResumeController
);

module.exports = router;
