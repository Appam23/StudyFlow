import { test, expect } from "@playwright/test";
import { MongoMemoryServer } from "mongodb-memory-server";
import { createServer } from "vite";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const mongoose = require("mongoose");
const app = require("../../app.js");
const Assignment = require("../../models/Assignment.js");
const Session = require("../../models/Session.js");
const User = require("../../models/User.js");
const projectRoot = fileURLToPath(new URL("../../", import.meta.url));

let mongoServer;
let apiServer;
let viteServer;
let baseUrl;
let originalApiUrl;
let originalClientOrigin;

test.beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());

  apiServer = app.listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    apiServer.once("listening", resolve);
    apiServer.once("error", reject);
  });

  originalApiUrl = process.env.VITE_API_URL;
  originalClientOrigin = process.env.CLIENT_ORIGIN;
  process.env.VITE_API_URL = "";
  viteServer = await createServer({
    configFile: path.join(projectRoot, "vite.config.mjs"),
    server: {
      host: "127.0.0.1",
      port: 0,
      proxy: {
        "/api": `http://127.0.0.1:${apiServer.address().port}`,
      },
    },
  });
  await viteServer.listen();
  baseUrl = `http://127.0.0.1:${viteServer.httpServer.address().port}`;
  process.env.CLIENT_ORIGIN = baseUrl;
});

test.afterAll(async () => {
  if (viteServer) {
    await viteServer.close();
  }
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
  if (originalApiUrl === undefined) {
    delete process.env.VITE_API_URL;
  } else {
    process.env.VITE_API_URL = originalApiUrl;
  }
  if (originalClientOrigin === undefined) {
    delete process.env.CLIENT_ORIGIN;
  } else {
    process.env.CLIENT_ORIGIN = originalClientOrigin;
  }
});

test.beforeEach(async () => {
  await Assignment.deleteMany({});
  await Session.deleteMany({});
  await User.deleteMany({});
});

test("user can create, search, edit, and confirm deletion of an assignment", async ({
  page,
}) => {
  await page.goto(baseUrl);
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await page.getByRole("button", { name: "Create an account" }).click();
  await page.getByLabel("Email").fill("e2e-student@example.com");
  await page.getByLabel("Password").fill("e2e-secure-password-2026");
  await page.getByRole("button", { name: "Create account" }).click();

  await page.getByPlaceholder("Assignment title").fill("Test Assignment");
  await page.getByPlaceholder("Course name").fill("Test Course");
  await page.getByLabel("Due date").fill("2099-12-31");
  await page.getByRole("button", { name: "Add Assignment" }).click();

  const assignmentCard = page
    .locator("#assignment-list article")
    .filter({ has: page.getByRole("heading", { name: "Test Assignment" }) });
  await expect(assignmentCard).toBeVisible();
  await expect(assignmentCard).toContainText("Test Course");
  await expect(page.locator(".progress-card").first()).toContainText("1");

  const search = page.getByRole("searchbox", {
    name: "Search assignments or courses",
  });
  await search.fill("tEsT");
  await expect(assignmentCard).toBeVisible();

  const statusFilter = page.getByLabel("Filter by assignment status");
  await statusFilter.selectOption("In Progress");
  await expect(assignmentCard).toHaveCount(0);
  await statusFilter.selectOption("All");
  await expect(assignmentCard).toBeVisible();

  await assignmentCard.getByRole("button", { name: "Edit" }).click();
  const editDialog = page.getByRole("dialog", { name: "Edit Assignment" });
  await editDialog.locator("input").first().fill("Updated Test Assignment");
  await editDialog.locator("input").nth(1).fill("Updated Course");
  await editDialog.getByLabel("Due date").fill("2099-12-30");
  await editDialog.locator("select").selectOption("Completed");
  await editDialog.getByRole("button", { name: "Save Changes" }).click();

  const updatedCard = page
    .locator("#assignment-list article")
    .filter({
      has: page.getByRole("heading", { name: "Updated Test Assignment" }),
    });
  await expect(updatedCard).toBeVisible();
  await expect(updatedCard).toContainText("Updated Course");

  await updatedCard.getByRole("button", { name: "Delete" }).click();
  let confirmation = updatedCard.getByRole("group", {
    name: "Delete this assignment?",
  });
  await expect(confirmation).toBeVisible();
  await confirmation.getByRole("button", { name: "Cancel" }).click();
  await expect(updatedCard).toBeVisible();

  await updatedCard.getByRole("button", { name: "Delete" }).click();
  confirmation = updatedCard.getByRole("group", {
    name: "Delete this assignment?",
  });
  await confirmation.getByRole("button", { name: "Delete" }).click();
  await expect(updatedCard).toHaveCount(0);

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page.getByRole("heading", { name: "Welcome back" })).toBeVisible();
  await page.getByLabel("Email").fill("e2e-student@example.com");
  await page.getByLabel("Password").fill("e2e-secure-password-2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("No assignments yet.")).toBeVisible();
});
