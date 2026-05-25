const express = require("express");
const cors = require("cors");
const authRoutes = require("./routes/auth");
const { dummyDataTable } = require("./db/tables");
const { authenticateToken } = require("./middleware/authenticateToken");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get("/", (_req, res) => {
  res.json({
    message: "Authentication backend is running",
  });
});

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
  });
});

app.use("/auth", authRoutes);

app.get("/api/protected", authenticateToken, (req, res) => {
  res.json({
    message: "You have access to this protected endpoint",
    user: req.user,
  });
});

app.get("/api/dummy-data", authenticateToken, (_req, res) => {
  res.json({
    data: dummyDataTable.findAll(),
  });
});

app.listen(port, () => {
  console.log(`Backend listening on port ${port}`);
});
