
const { indexResume } = require("../services/resumeIndex.service");

async function indexResumeController(req, res) {
    try {
        const { interviewReportId } = req.body;

        if (!interviewReportId) {
            return res.status(400).json({
                success: false,
                message: "Interview report ID is required",
            });
        }

        const result = await indexResume(
            interviewReportId,
            req.user._id
        );

        return res.status(200).json({
            success: true,
            ...result,
        });

    } catch (error) {
        console.error("Resume indexing error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Failed to index resume",
        });
    }
}

module.exports = {
    indexResumeController,
};
