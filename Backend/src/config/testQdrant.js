const qdrantClient = require("./qdrant");

async function testConnection() {
    try {
        const result = await qdrantClient.getCollections();

        console.log("Qdrant connected successfully!");
        console.log("Collections:", result.collections);
    } catch (error) {
        console.error("Qdrant connection failed:", error.message);
    }
}

testConnection();