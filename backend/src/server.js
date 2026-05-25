const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const authRoutes = require("./routes/auth");
const { dummyDataTable } = require("./db/tables");
const { authenticateToken } = require("./middleware/authenticateToken");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 3000;
const allowedOrigins = (process.env.CLIENT_ORIGINS || "http://localhost:5173,http://localhost:5174")
  .split(",")
  .map((origin) => origin.trim());

app.use(
  cors({
    credentials: true,
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error("Origin is not allowed by CORS"));
    },
  }),
);
app.use(cookieParser());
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

app.get("/api/protected/dummy-data", authenticateToken, (_req, res) => {
  res.json({
    data: dummyDataTable.findAll(),
  });
});

app.listen(port, () => {
  console.log(`Backend listening on port ${port}`);
});
