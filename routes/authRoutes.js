const express = require("express");
const {
  createHash,
  randomBytes,
  scrypt: scryptCallback,
  timingSafeEqual,
} = require("node:crypto");
const { promisify } = require("node:util");
const { rateLimit } = require("express-rate-limit");
const Session = require("../models/Session");
const User = require("../models/User");
const { requireAuth, SESSION_COOKIE } = require("../middleware/requireAuth");

const router = express.Router();
const scrypt = promisify(scryptCallback);
const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const PASSWORD_MAX_BYTES = 128;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DUMMY_PASSWORD_HASH = `${"0".repeat(32)}:${"0".repeat(128)}`;

function createAuthRateLimit() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: "Too many authentication attempts. Try again later." },
  });
}

const registerRateLimit = createAuthRateLimit();
const loginRateLimit = createAuthRateLimit();

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = await scrypt(password, salt, 64);
  return `${salt}:${derivedKey.toString("hex")}`;
}

async function verifyPassword(password, passwordHash) {
  const [salt, storedKeyHex] = passwordHash.split(":");
  if (!salt || !storedKeyHex) return false;

  const storedKey = Buffer.from(storedKeyHex, "hex");
  const derivedKey = await scrypt(password, salt, storedKey.length);
  return storedKey.length === derivedKey.length &&
    timingSafeEqual(storedKey, derivedKey);
}

function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DURATION_MS,
  });
}

async function startSession(user, res) {
  const token = randomBytes(32).toString("base64url");
  await Session.create({
    tokenHash: createHash("sha256").update(token).digest("hex"),
    user: user._id,
    expiresAt: new Date(Date.now() + SESSION_DURATION_MS),
  });
  setSessionCookie(res, token);
}

function isValidCredentials(email, password) {
  return (
    typeof email === "string" &&
    EMAIL_PATTERN.test(email.trim()) &&
    typeof password === "string" &&
    Buffer.byteLength(password, "utf8") >= 12 &&
    Buffer.byteLength(password, "utf8") <= PASSWORD_MAX_BYTES
  );
}

router.post("/register", registerRateLimit, async (req, res) => {
  const { email, password } = req.body ?? {};
  if (!isValidCredentials(email, password)) {
    return res.status(400).json({
      message: "Use a valid email and a password between 12 and 128 bytes.",
    });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const passwordHash = await hashPassword(password);
    const user = await User.create({ email: normalizedEmail, passwordHash });
    await startSession(user, res);
    res.status(201).json({ user: { id: user.id, email: user.email } });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "An account already exists for this email." });
    }
    console.error("Failed to create account:", error.message);
    res.status(500).json({ message: "Failed to create account" });
  }
});

router.post("/login", loginRateLimit, async (req, res) => {
  const { email, password } = req.body ?? {};
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES
  ) {
    return res.status(400).json({ message: "Invalid email or password" });
  }

  try {
    const user = await User.findOne({ email: email.trim().toLowerCase() })
      .select("+passwordHash");
    const passwordMatches = await verifyPassword(
      password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH
    );

    if (!user || !passwordMatches) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    await startSession(user, res);
    res.json({ user: { id: user.id, email: user.email } });
  } catch (error) {
    console.error("Failed to log in:", error.message);
    res.status(500).json({ message: "Failed to log in" });
  }
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: { id: req.user.id, email: req.user.email } });
});

router.post("/logout", async (req, res) => {
  const token = req.headers.cookie
    ?.split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);

  try {
    if (token) {
      const tokenHash = createHash("sha256").update(token).digest("hex");
      await Session.deleteOne({ tokenHash });
    }
    res.clearCookie(SESSION_COOKIE, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });
    res.status(204).end();
  } catch (error) {
    console.error("Failed to log out:", error.message);
    res.status(500).json({ message: "Failed to log out" });
  }
});

module.exports = router;
