require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const path = require("path");
const assignmentRoutes = require("./routes/assignmentRoutes");

const app = express();
const PORT = process.env.PORT || 3000;
const clientDist = path.join(__dirname, "client", "dist");

app.use(cors());
app.use(express.json());
app.use("/api/assignments", assignmentRoutes);

app.use(express.static(clientDist));
app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api/")) {
    return next();
  }

  res.sendFile(path.join(clientDist, "index.html"), (error) => {
    if (error) next();
  });
});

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