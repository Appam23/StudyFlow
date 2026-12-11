import assert from "node:assert/strict";
import test from "node:test";
import {
  filterAssignments,
  getDueDateInfo,
  summarizeAssignments,
} from "./assignmentUtils.mjs";

const assignments = [
  {
    title: "Cell Biology",
    course: "Biology",
    status: "Not Started",
    dueDate: "2026-12-17T00:00:00.000Z",
  },
  {
    title: "Essay",
    course: "English",
    status: "In Progress",
    dueDate: "2026-12-10T00:00:00.000Z",
  },
  {
    title: "Lab Report",
    course: "Chemistry",
    status: "Completed",
    dueDate: "2026-12-09T00:00:00.000Z",
  },
];

test("searches titles and courses without case sensitivity or outer spaces", () => {
  assert.deepEqual(
    filterAssignments(assignments, "  bIoLoGy  ", "All").map(
      (assignment) => assignment.title
    ),
    ["Cell Biology"]
  );
});

test("filters assignments by status", () => {
  assert.deepEqual(
    filterAssignments(assignments, "", "In Progress").map(
      (assignment) => assignment.title
    ),
    ["Essay"]
  );
});

test("summarizes all assignment statuses", () => {
  assert.deepEqual(summarizeAssignments(assignments), {
    total: 3,
    notStarted: 1,
    inProgress: 1,
    completed: 1,
  });
});

test("labels due dates today, within seven days, and overdue", () => {
  const today = new Date(2026, 11, 10);

  assert.deepEqual(
    getDueDateInfo({ ...assignments[1], dueDate: "2026-12-10" }, today),
    { tone: "due-soon", label: "Due today" }
  );
  assert.deepEqual(
    getDueDateInfo({ ...assignments[0], dueDate: "2026-12-17" }, today),
    { tone: "due-soon", label: "Due in 7 days" }
  );
  assert.deepEqual(
    getDueDateInfo({ ...assignments[1], dueDate: "2026-12-09" }, today),
    { tone: "overdue", label: "Overdue by 1 day" }
  );
});

test("does not mark completed assignments as overdue", () => {
  assert.deepEqual(
    getDueDateInfo(assignments[2], new Date(2026, 11, 10)),
    { tone: "", label: "" }
  );
});
