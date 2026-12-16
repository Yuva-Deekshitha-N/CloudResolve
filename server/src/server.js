require("dotenv").config();

const mongoose = require("mongoose");
const app = require("./app");
const connectDB = require("./config/db");

const PORT = process.env.PORT || 5000;

let server;

const startServer = async () => {
  try {
    await connectDB();

    server = app.listen(PORT, () => {
      console.log(
        `CloudResolve server running on port ${PORT}`
      );
      console.log(
        `Health API: http://localhost:${PORT}/api/health`
      );
    });

    server.on("error", async (error) => {
      console.error("Server error:", error.message);
      await mongoose.disconnect();
      process.exit(1);
    });
  } catch (error) {
    console.error(
      "Server startup failed:",
      error.message
    );

    await mongoose.disconnect();
    process.exit(1);
  }
};

const shutdown = async () => {
  console.log("Shutting down CloudResolve...");

  if (server) {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  } else {
    await mongoose.disconnect();
    process.exit(0);
  }
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

startServer();