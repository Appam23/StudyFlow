const DEVELOPMENT_ORIGINS = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

function verifyOrigin(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  const origin = req.get("origin");
  const configuredOrigins = (process.env.CLIENT_ORIGIN ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);

  if (!origin) {
    return res.status(403).json({ message: "A trusted origin is required" });
  }

  let originHost;
  try {
    originHost = new URL(origin).host;
  } catch {
    return res.status(403).json({ message: "Untrusted request origin" });
  }

  const isAllowed =
    configuredOrigins.length > 0
      ? configuredOrigins.includes(origin)
      : originHost === req.get("host") ||
        (process.env.NODE_ENV !== "production" &&
          DEVELOPMENT_ORIGINS.has(origin));

  if (!isAllowed) {
    return res.status(403).json({ message: "Untrusted request origin" });
  }

  next();
}

module.exports = verifyOrigin;
