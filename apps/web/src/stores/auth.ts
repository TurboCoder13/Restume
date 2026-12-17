import { createRoot } from "solid-js";
import { createSyncStore } from "../lib/syncStore";
import {
  type AuthProbeResult,
  type AuthUser,
  login,
  logout,
  probeAuth,
  userDisplayName,
} from "../api/auth";

interface AuthState {
  loading: boolean;
  cloudEnabled: boolean;
  requireAuth: boolean;
  user: AuthUser | null;
  /** When true, show the pre-WorkOS sign-in confirm dialog (policy consent). */
  signInDialogOpen: boolean;
}

function createAuthStore() {
  const [state, setState] = createSyncStore<AuthState>({
    loading: true,
    cloudEnabled: false,
    requireAuth: false,
    user: null,
    signInDialogOpen: false,
  });

  function applyProbe(result: AuthProbeResult) {
    if (result.mode === "self-hosted") {
      setState((s) => {
        Object.assign(s, { cloudEnabled: false, requireAuth: false, user: null, loading: false });
      });
      return;
    }

    setState((s) => {
      Object.assign(s, {
        cloudEnabled: true,
        requireAuth: result.requireAuth,
        user: result.user,
        loading: false,
      });
    });
  }

  async function refresh() {
    setState((s) => {
      s.loading = true;
    });
    try {
      applyProbe(await probeAuth());
    } catch (error) {
      console.error("Failed to probe auth:", error);
      setState((s) => {
        Object.assign(s, { cloudEnabled: false, requireAuth: false, user: null, loading: false });
      });
    }
  }

  async function signOut() {
    if (!state.cloudEnabled) return;
    try {
      await logout();
    } finally {
      setState((s) => {
        s.user = null;
      });
    }
  }

  function displayName(user: AuthUser): string {
    return userDisplayName(user);
  }

  function clearUser() {
    setState((s) => {
      s.user = null;
    });
  }

  /** Open the confirm dialog (policy consent) before redirecting to WorkOS. */
  function requestSignIn() {
    if (!state.cloudEnabled) return;
    setState((s) => {
      s.signInDialogOpen = true;
    });
  }

  function closeSignInDialog() {
    setState((s) => {
      s.signInDialogOpen = false;
    });
  }

  /** Confirm consent and redirect to `/auth/login`. */
  function confirmSignIn() {
    setState((s) => {
      s.signInDialogOpen = false;
    });
    login();
  }

  return {
    get state() {
      return state;
    },
    refresh,
    /** Opens the sign-in confirm dialog; use {@link confirmSignIn} to redirect. */
    signIn: requestSignIn,
    closeSignInDialog,
    confirmSignIn,
    signOut,
    clearUser,
    displayName,
  };
}

export const authStore = createRoot(createAuthStore);
