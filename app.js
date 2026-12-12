const express = require("express");
const cors = require("cors");
const path = require("path");
const verifyOrigin = require("./middleware/verifyOrigin");
const authRoutes = require("./routes/authRoutes");
const assignmentRoutes = require("./routes/assignmentRoutes");

const app = express();
const clientDist = path.join(__dirname, "client", "dist");

app.use(cors());
app.use(express.json());
app.use(verifyOrigin);
app.use("/api/auth", authRoutes);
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

module.exports = app;
