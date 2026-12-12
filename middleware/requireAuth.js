const { createHash } = require("node:crypto");
const Session = require("../models/Session");

const SESSION_COOKIE = "studyflow_session";

function getSessionToken(req) {
  const cookies = req.headers.cookie?.split(";") ?? [];
  const cookie = cookies
    .map((item) => item.trim())
    .find((item) => item.startsWith(`${SESSION_COOKIE}=`));

  return cookie?.slice(SESSION_COOKIE.length + 1);
}

async function requireAuth(req, res, next) {
  const token = getSessionToken(req);
  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  try {
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const session = await Session.findOne({
      tokenHash,
      expiresAt: { $gt: new Date() },
    }).populate("user");

    if (!session?.user) {
      return res.status(401).json({ message: "Authentication required" });
    }

    req.user = session.user;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = { requireAuth, SESSION_COOKIE };
