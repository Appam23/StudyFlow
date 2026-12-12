<script>
  import AuthPage from "./AuthPage.svelte";
  import {
    filterAssignments,
    getDueDateInfo,
    summarizeAssignments,
  } from "./assignmentUtils.mjs";

  const API_BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";
  const API_URL = `${API_BASE_URL}/api/assignments`;
  const AUTH_URL = `${API_BASE_URL}/api/auth`;

  let assignments = [];
  let currentUser = null;
  let isCheckingSession = true;
  let title = "";
  let course = "";
  let dueDate = "";
  let status = "Not Started";
  let errorMessage = "";
  let searchTerm = "";
  let statusFilter = "All";
  let filteredAssignments = [];
  let pendingDeleteId = null;
  let progressSummary = {
    total: 0,
    notStarted: 0,
    inProgress: 0,
    completed: 0,
  };

  $: filteredAssignments = filterAssignments(
    assignments,
    searchTerm,
    statusFilter
  );
  $: progressSummary = summarizeAssignments(assignments);

  async function fetchProtected(url, options) {
    const response = await fetch(url, options);
    if (response.status === 401) {
      currentUser = null;
      assignments = [];
      errorMessage = "Your session expired. Please sign in again.";
      throw new Error(errorMessage);
    }
    return response;
  }

  async function loadAssignments() {
    try {
      const response = await fetchProtected(API_URL);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch assignments");
      }
      assignments = data;
      errorMessage = "";
    } catch (error) {
      errorMessage = error.message || "Could not connect to StudyFlow.";
    }
  }

  async function checkSession() {
    try {
      const response = await fetch(`${AUTH_URL}/me`);
      if (response.status === 401) return;

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to verify your session");
      }

      currentUser = data.user;
      await loadAssignments();
    } catch (error) {
      errorMessage = error.message || "Could not connect to StudyFlow.";
    } finally {
      isCheckingSession = false;
    }
  }

  async function handleAuthenticated(user) {
    currentUser = user;
    errorMessage = "";
    await loadAssignments();
  }

  async function logout() {
    try {
      const response = await fetch(`${AUTH_URL}/logout`, { method: "POST" });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Failed to sign out");
      }

      currentUser = null;
      assignments = [];
      errorMessage = "";
    } catch (error) {
      errorMessage = error.message || "Could not connect to StudyFlow.";
    }
  }

  async function addAssignment(event) {
    event.preventDefault();

    try {
      const response = await fetchProtected(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ title, course, dueDate, status }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to create assignment");
      }

      title = "";
      course = "";
      dueDate = "";
      status = "Not Started";
      await loadAssignments();
    } catch (error) {
      errorMessage = error.message || "Could not connect to StudyFlow.";
    }
  }

  function requestDelete(id) {
    pendingDeleteId = id;
  }

  function cancelDelete() {
    pendingDeleteId = null;
  }

  async function deleteAssignment(assignment) {
    try {
      const response = await fetchProtected(`${API_URL}/${assignment._id}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to delete assignment");
      }

      pendingDeleteId = null;
      await loadAssignments();
    } catch (error) {
      errorMessage = error.message || "Could not connect to StudyFlow.";
    }
  }

  let editingAssignment = null;

  function startEditing(assignment) {
    editingAssignment = {
      ...assignment,
      dueDate: assignment.dueDate.slice(0, 10),
    };
  }

  function cancelEditing() {
    editingAssignment = null;
  }

  async function saveEdit() {
    try {
      const response = await fetchProtected(
        `${API_URL}/${editingAssignment._id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            title: editingAssignment.title,
            course: editingAssignment.course,
            dueDate: editingAssignment.dueDate,
            status: editingAssignment.status,
          }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Failed to update assignment");
      }

      editingAssignment = null;
      await loadAssignments();
    } catch (error) {
      errorMessage = error.message || "Could not connect to StudyFlow.";
    }
  }

  checkSession();
</script>

{#if isCheckingSession}
  <main class="auth-loading">
    <p>Checking your session...</p>
  </main>
{:else if !currentUser}
  <AuthPage
    onAuthenticated={handleAuthenticated}
    initialError={errorMessage}
  />
{:else}
<main>
  <div class="account-bar">
    <span>Signed in as {currentUser.email}</span>
    <button class="sign-out-button" type="button" onclick={logout}>
      Sign out
    </button>
  </div>
  <header class="page-header">
    <p class="brand-label">StudyFlow</p>
    <h1>Stay on top of your studies</h1>
    <p class="page-description">
      Keep your assignments organized, track due dates, and make steady progress
      in every course.
    </p>
  </header>

  <form class="edit-form" onsubmit={addAssignment}>
    <input bind:value={title} placeholder="Assignment title" required />
    <input bind:value={course} placeholder="Course name" required />
    <label for="due-date">Due date</label>
    <input id="due-date" bind:value={dueDate} type="date" required />

    <select bind:value={status}>
      <option>Not Started</option>
      <option>In Progress</option>
      <option>Completed</option>
    </select>

    <button class="add-button" type="submit">Add Assignment</button>
  </form>

  {#if assignments.length === 0 && !errorMessage}
    <p class="empty-state">No assignments yet. Add one using the form above.</p>
  {/if}

  {#if errorMessage}
    <p class="error-message" role="alert">{errorMessage}</p>
  {/if}

  {#if assignments.length > 0}
    <section class="progress-overview" aria-labelledby="progress-overview-title">
      <h2 id="progress-overview-title">Progress overview</h2>
      <div class="progress-cards">
        <div class="progress-card">
          <span>Total assignments</span>
          <strong>{progressSummary.total}</strong>
        </div>
        <div class="progress-card">
          <span>Not started</span>
          <strong>{progressSummary.notStarted}</strong>
        </div>
        <div class="progress-card">
          <span>In progress</span>
          <strong>{progressSummary.inProgress}</strong>
        </div>
        <div class="progress-card">
          <span>Completed</span>
          <strong>{progressSummary.completed}</strong>
        </div>
      </div>
    </section>
  {/if}

  {#if assignments.length > 0}
    <div class="filter-controls">
      <input
        type="search"
        bind:value={searchTerm}
        placeholder="Search assignments or courses"
        aria-label="Search assignments or courses"
      />
      <select bind:value={statusFilter} aria-label="Filter by assignment status">
        <option value="All">All statuses</option>
        <option value="Not Started">Not Started</option>
        <option value="In Progress">In Progress</option>
        <option value="Completed">Completed</option>
      </select>
    </div>
  {/if}

  {#if assignments.length > 0 && filteredAssignments.length === 0}
    <p class="empty-state">No assignments match your search or filter.</p>
  {/if}

  <section id="assignment-list">
    {#each filteredAssignments as assignment}
      {@const dueDateInfo = getDueDateInfo(assignment)}
      <article>
        <h2>{assignment.title}</h2>
        <p>Course: {assignment.course}</p>
        <p class="due-date {dueDateInfo.tone}">
          Due date: {assignment.dueDate.slice(0, 10)}
          {#if dueDateInfo.label}
            <strong>({dueDateInfo.label})</strong>
          {/if}
        </p>
        <p>Status: {assignment.status}</p>
        <button class="delete" onclick={() => requestDelete(assignment._id)}>
        Delete
        </button>
        <button class="edit-button" onclick={() => startEditing(assignment)}>
        Edit
        </button>
        {#if pendingDeleteId === assignment._id}
          <div
            class="delete-confirmation"
            role="group"
            aria-labelledby="delete-confirmation-title"
          >
            <h3 id="delete-confirmation-title">Delete this assignment?</h3>
            <p>{assignment.title} cannot be restored.</p>
            <div class="delete-confirmation-actions">
              <button
                class="confirm-delete"
                onclick={() => deleteAssignment(assignment)}
              >
                Delete
              </button>
              <button class="cancel-delete" onclick={cancelDelete}>
                Cancel
              </button>
            </div>
          </div>
        {/if}
      </article>
    {/each}
    </section>

    {#if editingAssignment}
      <div
        class="modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-heading"
      >
        <form
          class="edit-form modal"
          onsubmit={(event) => {
            event.preventDefault();
            saveEdit();
          }}
        >
          <h2 id="edit-heading">Edit Assignment</h2>

          <input bind:value={editingAssignment.title} required />
          <input bind:value={editingAssignment.course} required />
          <label for="edit-due-date">Due date</label>
          <input
            id="edit-due-date"
            type="date"
            bind:value={editingAssignment.dueDate}
            required
          />

          <select bind:value={editingAssignment.status}>
            <option value="Not Started">Not Started</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>

          <button type="submit">Save Changes</button>
          <button type="button" onclick={cancelEditing}>Cancel</button>
        </form>
      </div>
    {/if}
  
</main>
{/if}

<style>
  :global(*) {
    box-sizing: border-box;
  }

  :global(body) {
    margin: 0;
    min-height: 100vh;
    background-color: #f7f9ff;
    background-image:
      linear-gradient(rgb(255 255 255 / 28%), rgb(255 255 255 / 28%)),
      url("/study-desk.png");
    background-position: center;
    background-size: cover;
    background-attachment: fixed;
    background-repeat: no-repeat;
    font-family: Arial, sans-serif;
    color: #172033;
  }

  main {
    max-width: 1440px;
    margin: 0 auto;
    padding: 40px 20px;
  }

  .auth-loading {
    display: grid;
    min-height: 100vh;
    place-items: center;
    color: #334155;
  }

  .account-bar {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    gap: 12px;
    margin-bottom: 20px;
    color: #334155;
  }

  .sign-out-button {
    padding: 9px 14px;
    background: #403c8e;
  }

  .sign-out-button:hover {
    background: #334155;
  }

  h1 {
    margin: 8px 0;
    color: #172554;
    text-align: center;
  }

  .page-header {
    margin-bottom: 28px;
    text-align: center;
  }

  .brand-label {
    margin: 0;
    color: #334155;
    font-size: 0.85rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }

  .page-description {
    max-width: 520px;
    margin: 0 auto;
    color: #1e293b;
    line-height: 1.6;
  }

  form {
    display: grid;
    gap: 12px;
    max-width: 560px;
    margin: 30px auto;
    padding: 24px;
    background: white;
    border-radius: 16px;
    box-shadow: 0 8px 20px rgb(15 23 42 / 10%);
  }

  input,
  select,
  button {
    padding: 12px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    font-size: 16px;
  }

  button {
    border: none;
    background: #623B78;
    color: white;
    cursor: pointer;
  }

  button.delete,
  button.edit-button {
    box-shadow: 0 4px 10px rgb(15 23 42 / 20%);
  }

  button.delete {
    background: #dc2626;
  }

  button.delete:hover,
  button.edit-button:hover {
    box-shadow: 0 6px 14px rgb(15 23 42 / 28%);
  }

  button.delete:hover {
    background: #b91c1c;
  }

  button.add-button {
    background: #9567BD;
    box-shadow: 0 4px 10px rgb(146 157 69 / 25%);
  }

  button.add-button:hover {
    background: #7B843A;
    box-shadow: 0 6px 14px rgb(146 157 69 / 35%);
  }

  #assignment-list {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 16px;
  }

.error-message {
  color: #b91c1c;
  text-align: center;
}

.empty-state {
  text-align: center;
}

.due-date.overdue {
  color: #b91c1c;
  font-weight: 700;
}

.due-date.due-soon {
  color: #92400e;
  font-weight: 700;
}

.filter-controls {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 220px;
  gap: 12px;
  max-width: 800px;
  margin: 0 auto 24px;
}

.progress-overview {
  max-width: 1000px;
  margin: 0 auto 24px;
}

.progress-overview h2 {
  margin: 0 0 12px;
  color: #334155;
  font-size: 1.15rem;
  text-align: center;
}

.progress-cards {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.progress-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 14px;
  border-radius: 12px;
  background: white;
  box-shadow: 0 4px 12px rgb(15 23 42 / 10%);
  color: #475569;
  text-align: center;
}

.progress-card strong {
  color: #623b78;
  font-size: 1.5rem;
}

.edit-form {
  max-width: 560px;
  margin: 24px auto;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 10;
  display: grid;
  place-items: center;
  padding: 20px;
  background: rgb(15 23 42 / 55%);
}

.modal {
  width: min(100%, 560px);
  margin: 0;
}

  article {
    position: relative;
    padding: 18px;
    background: white;
    border-radius: 14px;
    box-shadow: 0 5px 15px #E1C8E7;
  }

  .delete-confirmation {
    position: absolute;
    inset: 0;
    z-index: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding: 18px;
    border-radius: 14px;
    background: rgb(255 255 255 / 96%);
    text-align: center;
  }

  .delete-confirmation h3 {
    margin: 0 0 8px;
    color: #b91c1c;
  }

  .delete-confirmation p {
    margin: 0 0 16px;
  }

  .delete-confirmation-actions {
    display: flex;
    justify-content: center;
    gap: 8px;
  }

  button.confirm-delete {
    background: #dc2626;
  }

  button.cancel-delete {
    background: #64748b;
  }

  form h2 {
  margin: 0;
  color: #1e3a8a;
}

.modal button:last-child {
  background: #64748b;
}

.modal button:last-child:hover {
  background: #475569;
}

  @media (max-width: 1200px) {
    #assignment-list {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  @media (max-width: 800px) {
    #assignment-list {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    .progress-cards {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (max-width: 600px) {
    main {
      padding: 24px 12px;
    }

    .filter-controls {
      grid-template-columns: 1fr;
    }

    #assignment-list {
      grid-template-columns: 1fr;
    }
  }
</style>