import { TestRouter } from "../../test/router";
import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { axeConfig } from "../../test/a11y";
import NotFound from "../NotFound";

const { navigateMock } = vi.hoisted(() => ({
  navigateMock: vi.fn(),
}));

vi.mock("@solidjs/router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@solidjs/router")>();
  return {
    ...actual,
    useLocation: () => ({
      pathname: "/missing-page",
      search: "",
      hash: "",
      state: null,
      query: {},
    }),
    useNavigate: () => navigateMock,
  };
});

describe("NotFound page", () => {
  it("renders a helpful 404 message with navigation actions", () => {
    navigateMock.mockClear();

    render(() => <TestRouter routes={[{ path: "*", component: NotFound }]} />);

    expect(screen.getByTestId("not-found-page")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByText(/missing-page/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Back to resumes" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open account" })).toHaveAttribute("href", "/account");
  });

  it("navigates home when the primary action is clicked", () => {
    navigateMock.mockClear();

    render(() => <TestRouter routes={[{ path: "*", component: NotFound }]} />);

    fireEvent.click(screen.getByRole("button", { name: "Back to resumes" }));
    expect(navigateMock).toHaveBeenCalledWith("/", { replace: true });
  });
});

describe("NotFound accessibility", () => {
  it("has no axe violations when rendered", async () => {
    const { container } = render(() => (
      <TestRouter routes={[{ path: "*", component: NotFound }]} />
    ));

    expect(await axe(container, axeConfig)).toHaveNoViolations();
  });
});
