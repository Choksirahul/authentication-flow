const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { transferCodesTable, usersTable } = require("../db/tables");
const { authenticateToken } = require("../middleware/authenticateToken");

const router = express.Router();
const jwtSecret = process.env.JWT_SECRET || "dev-jwt-secret-change-me";
const transferCodeTtlMs = Number(process.env.TRANSFER_CODE_TTL_MS || 2 * 60 * 1000);

function toSafeUser(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
  };
}

function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
    },
    jwtSecret,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "1h",
    },
  );
}

function getUserFromPayload(payload) {
  return usersTable.findOne((storedUser) => storedUser.id === payload.id);
}

function pruneExpiredTransferCodes() {
  const now = Date.now();
  const validCodes = transferCodesTable
    .findAll()
    .filter((transferCode) => new Date(transferCode.expiresAt).getTime() > now && !transferCode.usedAt);

  transferCodesTable.replaceAll(validCodes);
  return validCodes;
}

router.post("/register", async (req, res) => {
  const { email, password, name } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: "Email and password are required",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = usersTable.findOne((user) => user.email === normalizedEmail);

  if (existingUser) {
    return res.status(409).json({
      message: "User already exists",
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    id: crypto.randomUUID(),
    email: normalizedEmail,
    name: name ? name.trim() : "",
    passwordHash,
    createdAt: new Date().toISOString(),
  };

  usersTable.insert(user);

  return res.status(201).json({
    message: "User registered successfully",
    token: createToken(user),
    user: toSafeUser(user),
  });
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: "Email and password are required",
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = usersTable.findOne((storedUser) => storedUser.email === normalizedEmail);

  if (!user) {
    return res.status(401).json({
      message: "Invalid email or password",
    });
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

  if (!isPasswordValid) {
    return res.status(401).json({
      message: "Invalid email or password",
    });
  }

  return res.json({
    message: "Login successful",
    token: createToken(user),
    user: toSafeUser(user),
  });
});

router.get("/me", authenticateToken, (req, res) => {
  const user = getUserFromPayload(req.user);

  if (!user) {
    return res.status(401).json({
      message: "User does not exist",
    });
  }

  return res.json({
    user: toSafeUser(user),
  });
});

router.post("/transfer-code", authenticateToken, (req, res) => {
  const user = getUserFromPayload(req.user);

  if (!user) {
    return res.status(401).json({
      message: "User does not exist",
    });
  }

  pruneExpiredTransferCodes();

  const code = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + transferCodeTtlMs).toISOString();

  transferCodesTable.insert({
    code,
    userId: user.id,
    createdAt: new Date().toISOString(),
    expiresAt,
    usedAt: null,
  });

  return res.status(201).json({
    code,
    expiresAt,
  });
});

router.post("/exchange-code", (req, res) => {
  const { code } = req.body;

  if (!code) {
    return res.status(400).json({
      message: "Transfer code is required",
    });
  }

  const validCodes = pruneExpiredTransferCodes();
  const transferCode = validCodes.find((storedCode) => storedCode.code === code);

  if (!transferCode) {
    return res.status(401).json({
      message: "Invalid or expired transfer code",
    });
  }

  const user = usersTable.findOne((storedUser) => storedUser.id === transferCode.userId);

  if (!user) {
    return res.status(401).json({
      message: "User does not exist",
    });
  }

  transferCodesTable.replaceAll(validCodes.filter((storedCode) => storedCode.code !== code));

  return res.json({
    message: "Transfer code exchanged successfully",
    token: createToken(user),
    user: toSafeUser(user),
  });
});

router.post("/logout", (_req, res) => {
  return res.json({
    message: "Logged out successfully",
  });
});

module.exports = router;
