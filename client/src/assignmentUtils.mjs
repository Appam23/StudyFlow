export function filterAssignments(assignments, searchTerm, statusFilter) {
  const query = searchTerm.trim().toLowerCase();

  return assignments.filter((assignment) => {
    const matchesSearch = `${assignment.title} ${assignment.course}`
      .toLowerCase()
      .includes(query);
    const matchesStatus =
      statusFilter === "All" || assignment.status === statusFilter;

    return matchesSearch && matchesStatus;
  });
}

export function summarizeAssignments(assignments) {
  return assignments.reduce(
    (summary, assignment) => {
      summary.total += 1;
      if (assignment.status === "Not Started") summary.notStarted += 1;
      if (assignment.status === "In Progress") summary.inProgress += 1;
      if (assignment.status === "Completed") summary.completed += 1;
      return summary;
    },
    { total: 0, notStarted: 0, inProgress: 0, completed: 0 }
  );
}

export function getDueDateInfo(assignment, today = new Date()) {
  if (assignment.status === "Completed") {
    return { tone: "", label: "" };
  }

  const [year, month, day] = assignment.dueDate
    .slice(0, 10)
    .split("-")
    .map(Number);
  const dueDay = Date.UTC(year, month - 1, day);
  const todayDay = Date.UTC(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  const daysUntilDue = Math.round((dueDay - todayDay) / 86400000);

  if (daysUntilDue < 0) {
    const daysOverdue = Math.abs(daysUntilDue);
    const dayLabel = daysOverdue === 1 ? "day" : "days";
    return {
      tone: "overdue",
      label: `Overdue by ${daysOverdue} ${dayLabel}`,
    };
  }

  if (daysUntilDue === 0) {
    return { tone: "due-soon", label: "Due today" };
  }

  if (daysUntilDue <= 7) {
    const dayLabel = daysUntilDue === 1 ? "day" : "days";
    return {
      tone: "due-soon",
      label: `Due in ${daysUntilDue} ${dayLabel}`,
    };
  }

  return { tone: "", label: "" };
}
