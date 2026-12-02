const qdrantClient = require("./qdrant");

const COLLECTION_NAME =
    process.env.QDRANT_COLLECTION || "resume_chunks";

async function createCollection() {
    try {
        const collections = await qdrantClient.getCollections();

        const exists = collections.collections.some(
            (collection) => collection.name === COLLECTION_NAME
        );

        if (exists) {
            console.log(`Collection '${COLLECTION_NAME}' already exists.`);
            return;
        }

        await qdrantClient.createCollection(COLLECTION_NAME, {
            vectors: {
                size: 768,
                distance: "Cosine",
            },
        });

        console.log(`Collection '${COLLECTION_NAME}' created successfully!`);

    } catch (error) {
        console.error("Collection creation failed:", error.message);
    }
}

createCollection();