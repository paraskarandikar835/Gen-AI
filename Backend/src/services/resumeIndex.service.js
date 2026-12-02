
const { randomUUID } = require("crypto");
const qdrantClient = require("../config/qdrant");
const { generateEmbedding } = require("./embedding.service");
const InterviewReport = require("../models/interviewReport.model");

const COLLECTION_NAME =
    process.env.QDRANT_COLLECTION || "resume_chunks";

function splitIntoChunks(text, chunkSize = 1000, overlap = 150) {
    const words = text.split(/\s+/);
    const chunks = [];

    for (let i = 0; i < words.length; i += chunkSize - overlap) {
        const chunk = words.slice(i, i + chunkSize).join(" ");

        if (chunk.trim()) {
            chunks.push(chunk);
        }
    }

    return chunks;
}

async function indexResume(interviewReportId, userId) {
    const report = await InterviewReport.findOne({
        _id: interviewReportId,
        user: userId,
    });

    if (!report) {
        throw new Error("Interview report not found");
    }

    if (!report.resume || !report.resume.trim()) {
        throw new Error("Resume text is empty");
    }

    const chunks = splitIntoChunks(report.resume);

    const points = [];

    for (let i = 0; i < chunks.length; i++) {
        const vector = await generateEmbedding(chunks[i]);

        points.push({
            id: randomUUID(),
            vector,
            payload: {
                userId: userId.toString(),
                interviewReportId: report._id.toString(),
                chunkIndex: i,
                text: chunks[i],
            },
        });
    }

    await qdrantClient.upsert(COLLECTION_NAME, {
        wait: true,
        points,
    });

    return {
        message: "Resume indexed successfully",
        totalChunks: chunks.length,
    };
}

module.exports = {
    indexResume,
};
