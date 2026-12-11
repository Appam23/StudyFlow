require("dotenv").config();

const mongoose = require("mongoose");
const app = require("./app");
const PORT = process.env.PORT || 3000;

if (!process.env.MONGO_URI) {
  console.error("MongoDB connection failed: MONGO_URI is not set");
  process.exit(1);
}

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    app.listen(PORT, () => {
      console.log(`StudyFlow server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection failed:", error.message);
    process.exitCode = 1;
  });