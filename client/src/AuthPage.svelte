<script>
  export let onAuthenticated;
  export let initialError = "";

  const API_BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, "") || "";
  const AUTH_URL = `${API_BASE_URL}/api/auth`;

  let mode = "login";
  let email = "";
  let password = "";
  let errorMessage = initialError;
  let isSubmitting = false;

  async function submit(event) {
    event.preventDefault();
    errorMessage = "";
    isSubmitting = true;

    try {
      const response = await fetch(
        `${AUTH_URL}/${mode === "register" ? "register" : "login"}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || "Authentication failed");
      }

      password = "";
      await onAuthenticated(data.user);
    } catch (error) {
      errorMessage = error.message || "Could not connect to StudyFlow.";
    } finally {
      isSubmitting = false;
    }
  }

  function switchMode() {
    mode = mode === "login" ? "register" : "login";
    errorMessage = "";
  }
</script>

<main class="auth-shell">
  <section class="auth-card" aria-labelledby="auth-heading">
    <p class="brand-label">StudyFlow</p>
    <h1 id="auth-heading">
      {mode === "login" ? "Welcome back" : "Create your account"}
    </h1>
    <p class="auth-description">
      {mode === "login"
        ? "Sign in to manage your assignments and track your progress."
        : "Create an account to keep your assignments private and organized."}
    </p>

    <form class="auth-form" onsubmit={submit} aria-busy={isSubmitting}>
      <label for="auth-email">Email</label>
      <input
        id="auth-email"
        type="email"
        bind:value={email}
        autocomplete="email"
        required
      />

      <label for="auth-password">Password</label>
      <input
        id="auth-password"
        type="password"
        bind:value={password}
        autocomplete={mode === "login" ? "current-password" : "new-password"}
        minlength={mode === "register" ? 12 : undefined}
        required
      />

      {#if errorMessage}
        <p class="error-message" role="alert">{errorMessage}</p>
      {/if}

      <button class="auth-submit" type="submit" disabled={isSubmitting}>
        {isSubmitting
          ? "Please wait..."
          : mode === "login"
            ? "Sign in"
            : "Create account"}
      </button>
    </form>

    <p class="auth-switch-prompt">
      {mode === "login" ? "New to StudyFlow?" : "Already have an account?"}
      <button class="auth-switch" type="button" onclick={switchMode}>
        {mode === "login" ? "Create an account" : "Sign in"}
      </button>
    </p>
  </section>
</main>

<style>
  .auth-shell {
    display: grid;
    min-height: 100vh;
    place-items: center;
    padding: 24px;
  }

  .auth-card {
    width: min(100%, 460px);
    padding: 36px;
    border: 1px solid rgb(226 232 240 / 85%);
    border-radius: 20px;
    background: rgb(255 255 255 / 94%);
    box-shadow: 0 18px 48px rgb(15 23 42 / 16%);
  }

  .brand-label {
    margin: 0 0 12px;
    color: #623b78;
    font-size: 0.85rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-align: center;
    text-transform: uppercase;
  }

  h1 {
    margin: 0;
    color: #172554;
    font-size: clamp(1.7rem, 5vw, 2rem);
    text-align: center;
  }

  .auth-description {
    margin: 12px 0 24px;
    color: #475569;
    line-height: 1.55;
    text-align: center;
  }

  .auth-form {
    display: grid;
    gap: 10px;
    margin: 0;
    padding: 0;
    background: transparent;
    box-shadow: none;
  }

  .auth-form label {
    color: #334155;
    font-size: 0.95rem;
    font-weight: 600;
  }

  .auth-form input {
    width: 100%;
    padding: 12px;
    border: 1px solid #cbd5e1;
    border-radius: 8px;
    font: inherit;
  }

  .auth-form input:focus-visible,
  .auth-form button:focus-visible,
  .auth-switch:focus-visible {
    outline: 3px solid rgb(149 103 189 / 45%);
    outline-offset: 2px;
  }

  .auth-submit {
    margin-top: 10px;
    padding: 12px;
    border: 0;
    border-radius: 8px;
    background: #623b78;
    color: white;
    cursor: pointer;
    font: inherit;
    font-weight: 700;
  }

  .auth-submit:hover:not(:disabled) {
    background: #4e2f60;
  }

  .auth-submit:disabled {
    cursor: wait;
    opacity: 0.7;
  }

  .error-message {
    margin: 4px 0;
    color: #b91c1c;
    line-height: 1.4;
  }

  .auth-switch-prompt {
    margin: 22px 0 0;
    color: #475569;
    text-align: center;
  }

  .auth-switch {
    margin-left: 4px;
    padding: 4px;
    border: 0;
    background: transparent;
    color: #623b78;
    cursor: pointer;
    font: inherit;
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 3px;
  }

  @media (max-width: 480px) {
    .auth-card {
      padding: 28px 22px;
    }
  }
</style>
