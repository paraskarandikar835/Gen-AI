
require("dotenv").config({
    path: require("path").resolve(__dirname, "../../.env"),
});

const { GoogleGenAI } = require("@google/genai");

const apiKey =
    process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;

if (!apiKey) {
    throw new Error("Google API key is missing in Backend/.env");
}

const ai = new GoogleGenAI({
    apiKey,
});

const EMBEDDING_MODEL =
    process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-2";

const EMBEDDING_DIMENSION =
    Number(process.env.EMBEDDING_DIMENSION) || 768;

// Generate a vector from text
async function generateEmbedding(text, task = "document") {
    if (typeof text !== "string" || !text.trim()) {
        throw new Error("Text is required to generate an embedding");
    }

    const instruction =
        task === "query"
            ? "Represent this question for retrieving relevant resume information: "
            : "Represent this resume content for retrieval: ";

    const response = await ai.models.embedContent({
        model: EMBEDDING_MODEL,
        contents: instruction + text.trim(),
        config: {
            outputDimensionality: EMBEDDING_DIMENSION,
        },
    });

    const vector = response.embeddings?.[0]?.values;

    if (!vector || vector.length !== EMBEDDING_DIMENSION) {
        throw new Error("Invalid embedding returned by Gemini");
    }

    return vector;
}

module.exports = {
    generateEmbedding,
};
