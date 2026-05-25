const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const { usersTable } = require("../db/tables");

const router = express.Router();
const jwtSecret = process.env.JWT_SECRET || "dev-jwt-secret-change-me";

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

  const token = createToken(user);

  return res.status(201).json({
    message: "User registered successfully",
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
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

  const token = createToken(user);

  return res.json({
    message: "Login successful",
    token,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
  });
});

module.exports = router;
