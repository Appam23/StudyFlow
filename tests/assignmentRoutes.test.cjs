const assert = require("node:assert/strict");
const { createHash, randomBytes, scryptSync } = require("node:crypto");
const { after, before, beforeEach, test } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");
const Assignment = require("../models/Assignment");
const Session = require("../models/Session");
const User = require("../models/User");

let mongoServer;
let apiServer;
let apiBaseUrl;
let sessionCookie;

before(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  apiServer = app.listen(0);
  await new Promise((resolve, reject) => {
    apiServer.once("listening", resolve);
    apiServer.once("error", reject);
  });
  apiBaseUrl = `http://127.0.0.1:${apiServer.address().port}`;
});

after(async () => {
  if (apiServer) {
    await new Promise((resolve, reject) => {
      apiServer.close((error) => (error ? reject(error) : resolve()));
    });
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongoServer) {
    await mongoServer.stop();
  }
});

beforeEach(async () => {
  await Assignment.deleteMany({});
  await Session.deleteMany({});
  await User.deleteMany({});

  const password = "correct-horse-battery";
  const salt = randomBytes(16).toString("hex");
  const user = await User.create({
    email: "student@example.com",
    passwordHash: `${salt}:${scryptSync(password, salt, 64).toString("hex")}`,
  });
  const token = randomBytes(32).toString("base64url");
  await Session.create({
    tokenHash: createHash("sha256").update(token).digest("hex"),
    user: user._id,
    expiresAt: new Date(Date.now() + 60_000),
  });
  sessionCookie = `studyflow_session=${token}`;
});

async function request(
  path,
  { method = "GET", body, cookie = sessionCookie, origin = "http://localhost:5173" } = {}
) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      Origin: origin,
      ...(cookie ? { Cookie: cookie } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  return { response, data: await response.json() };
}

test("GET lists assignments ordered by due date", async () => {
  const user = await User.findOne({ email: "student@example.com" });
  await Assignment.create([
    {
      title: "Later assignment",
      course: "Biology",
      dueDate: "2026-12-15",
      owner: user._id,
    },
    {
      title: "Earlier assignment",
      course: "English",
      dueDate: "2026-12-10",
      owner: user._id,
    },
  ]);

  const { response, data } = await request("/api/assignments");

  assert.equal(response.status, 200);
  assert.deepEqual(
    data.map((assignment) => assignment.title),
    ["Earlier assignment", "Later assignment"]
  );
});

test("POST creates a valid assignment", async () => {
  const { response, data } = await request("/api/assignments", {
    method: "POST",
    body: {
      title: "Test assignment",
      course: "Biology",
      dueDate: "2026-12-10",
      status: "Not Started",
    },
  });

  assert.equal(response.status, 201);
  assert.equal(data.title, "Test assignment");
  assert.ok(await Assignment.findById(data._id));
  assert.equal(data.owner, (await User.findOne()).id);
});

test("POST rejects an assignment with an invalid title", async () => {
  const { response, data } = await request("/api/assignments", {
    method: "POST",
    body: {
      title: "X",
      course: "Biology",
      dueDate: "2026-12-10",
      status: "Not Started",
    },
  });

  assert.equal(response.status, 400);
  assert.match(data.message, /title/i);
});

test("PUT updates an assignment", async () => {
  const user = await User.findOne({ email: "student@example.com" });
  const assignment = await Assignment.create({
    title: "Draft",
    course: "English",
    dueDate: "2026-12-10",
    status: "Not Started",
    owner: user._id,
  });

  const { response, data } = await request(
    `/api/assignments/${assignment._id}`,
    {
      method: "PUT",
      body: { title: "Final draft", status: "In Progress" },
    }
  );

  assert.equal(response.status, 200);
  assert.equal(data.title, "Final draft");
  assert.equal(data.status, "In Progress");
});

test("DELETE removes an assignment", async () => {
  const user = await User.findOne({ email: "student@example.com" });
  const assignment = await Assignment.create({
    title: "Temporary assignment",
    course: "Chemistry",
    dueDate: "2026-12-10",
    owner: user._id,
  });

  const { response, data } = await request(
    `/api/assignments/${assignment._id}`,
    { method: "DELETE" }
  );

  assert.equal(response.status, 200);
  assert.equal(data.message, "Assignment deleted successfully");
  assert.equal(await Assignment.findById(assignment._id), null);
});

test("assignment routes reject requests without a session", async () => {
  const { response } = await request("/api/assignments", { cookie: null });
  assert.equal(response.status, 401);
});

test("state-changing requests reject untrusted origins", async () => {
  const { response } = await request("/api/assignments", {
    method: "POST",
    body: {
      title: "Blocked assignment",
      course: "Biology",
      dueDate: "2026-12-10",
    },
    origin: "https://untrusted.example",
  });

  assert.equal(response.status, 403);
});

test("users cannot list or modify another user's assignments", async () => {
  const owner = await User.findOne({ email: "student@example.com" });
  const assignment = await Assignment.create({
    title: "Private assignment",
    course: "Biology",
    dueDate: "2026-12-10",
    owner: owner._id,
  });
  const secondAccount = await request("/api/auth/register", {
    method: "POST",
    body: { email: "another@example.com", password: "another-secure-password" },
  });
  const secondCookie = secondAccount.response.headers
    .get("set-cookie")
    .split(";")[0];

  const { data: assignments } = await request("/api/assignments", {
    cookie: secondCookie,
  });
  const update = await request(`/api/assignments/${assignment._id}`, {
    method: "PUT",
    body: { title: "Stolen", owner: owner._id },
    cookie: secondCookie,
  });
  const deletion = await request(`/api/assignments/${assignment._id}`, {
    method: "DELETE",
    cookie: secondCookie,
  });

  assert.deepEqual(assignments, []);
  assert.equal(update.response.status, 404);
  assert.equal(deletion.response.status, 404);
  assert.equal((await Assignment.findById(assignment._id)).title, "Private assignment");
});

test("registration and login enforce password rules and generic credentials errors", async () => {
  const weakRegistration = await request("/api/auth/register", {
    method: "POST",
    body: { email: "weak@example.com", password: "short" },
    cookie: null,
  });
  const badLogin = await request("/api/auth/login", {
    method: "POST",
    body: { email: "student@example.com", password: "incorrect-password" },
    cookie: null,
  });
  const goodLogin = await request("/api/auth/login", {
    method: "POST",
    body: { email: "STUDENT@example.com", password: "correct-horse-battery" },
    cookie: null,
  });

  assert.equal(weakRegistration.response.status, 400);
  assert.equal(badLogin.response.status, 401);
  assert.equal(goodLogin.response.status, 200);
  assert.match(goodLogin.response.headers.get("set-cookie"), /HttpOnly/i);
});
