const assert = require("node:assert/strict");
const { after, before, beforeEach, test } = require("node:test");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const app = require("../app");
const Assignment = require("../models/Assignment");

let mongoServer;
let apiServer;
let apiBaseUrl;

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
});

async function request(path, { method = "GET", body } = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });

  return { response, data: await response.json() };
}

test("GET lists assignments ordered by due date", async () => {
  await Assignment.create([
    {
      title: "Later assignment",
      course: "Biology",
      dueDate: "2026-12-15",
    },
    {
      title: "Earlier assignment",
      course: "English",
      dueDate: "2026-12-10",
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
  const assignment = await Assignment.create({
    title: "Draft",
    course: "English",
    dueDate: "2026-12-10",
    status: "Not Started",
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
  const assignment = await Assignment.create({
    title: "Temporary assignment",
    course: "Chemistry",
    dueDate: "2026-12-10",
  });

  const { response, data } = await request(
    `/api/assignments/${assignment._id}`,
    { method: "DELETE" }
  );

  assert.equal(response.status, 200);
  assert.equal(data.message, "Assignment deleted successfully");
  assert.equal(await Assignment.findById(assignment._id), null);
});
