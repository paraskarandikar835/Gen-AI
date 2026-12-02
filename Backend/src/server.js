
require("dotenv").config();

const app = require("./app");
const connectToDB = require("./config/database");

const PORT = process.env.PORT || 5000;
const { Agent, setGlobalDispatcher } = require("undici");

const geminiAgent = new Agent({
  headersTimeout: 180_000,
  bodyTimeout: 180_000,
  connections: 20,
});

setGlobalDispatcher(geminiAgent);

async function startServer() {
  try {
    await connectToDB();

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup error:", error);
    process.exit(1);
  }
}

startServer();
