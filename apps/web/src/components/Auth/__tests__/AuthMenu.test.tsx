import { TestRouter } from "../../../test/router";
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { AuthMenu } from "../AuthMenu";

const { mockAuthState, signInMock } = vi.hoisted(() => ({
  mockAuthState: {
    loading: false,
    cloudEnabled: true,
    requireAuth: false,
    user: null as { id: string; email?: string; plan: string } | null,
    signInDialogOpen: false,
  },
  signInMock: vi.fn(),
}));

vi.mock("../../../stores/auth", () => ({
  authStore: {
    get state() {
      return mockAuthState;
    },
    signIn: signInMock,
    signOut: vi.fn(),
    displayName: () => "Test User",
  },
}));

describe("AuthMenu", () => {
  // Tests that sign a user in must not leak that state into later tests.
  afterEach(() => {
    mockAuthState.user = null;
  });

  it("shows a compact header sign-in without policy consent", () => {
    mockAuthState.loading = false;
    mockAuthState.cloudEnabled = true;
    mockAuthState.requireAuth = false;
    mockAuthState.user = null;

    render(() => <TestRouter routes={[{ path: "/", component: AuthMenu }]} />);

    expect(screen.getByTestId("header-sign-in")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign in to sync" })).toBeInTheDocument();
    expect(screen.queryByTestId("policy-consent")).not.toBeInTheDocument();
  });

  it("requests sign-in (opens confirm dialog) when the header button is clicked", () => {
    mockAuthState.user = null;
    signInMock.mockClear();

    render(() => <TestRouter routes={[{ path: "/", component: AuthMenu }]} />);

    fireEvent.click(screen.getByTestId("header-sign-in"));
    expect(signInMock).toHaveBeenCalledTimes(1);
  });

  it("names the account trigger by the visible display name (WCAG 2.5.3)", () => {
    mockAuthState.user = { id: "u1", email: "test@example.com", plan: "free" };

    render(() => <TestRouter routes={[{ path: "/", component: AuthMenu }]} />);

    // No aria-label: the name comes from the content, so it starts with the
    // visible display name. (jsdom loads no Tailwind, so both the visible and
    // the below-`sm` sr-only copy of the name are in the tree here.)
    const trigger = screen.getByRole("button", { name: /^Test User.*, account menu$/ });
    expect(trigger).not.toHaveAttribute("aria-label");
  });
});
