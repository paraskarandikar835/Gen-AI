require("dotenv").config({
    path: require("path").resolve(__dirname, "../../.env"),
});

const { QdrantClient } = require("@qdrant/js-client-rest");

if (!process.env.QDRANT_URL || !process.env.QDRANT_KEY) {
    throw new Error("QDRANT_URL or QDRANT_KEY is missing in Backend/.env");
}

const qdrantClient = new QdrantClient({
    url: process.env.QDRANT_URL,
    apiKey: process.env.QDRANT_KEY,
});

module.exports = qdrantClient;