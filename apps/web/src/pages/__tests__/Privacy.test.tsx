import { TestRouter } from "../../test/router";
import { describe, expect, it } from "vitest";
import { axe } from "vitest-axe";
import { render, screen } from "@solidjs/testing-library";
import { axeConfig } from "../../test/a11y";
import Privacy from "../Privacy";
import { PRIVACY_VERSION } from "../../lib/policies";

describe("Privacy page", () => {
  it("renders version and effective date", () => {
    render(() => <TestRouter routes={[{ path: "/", component: Privacy }]} />);

    expect(screen.getByTestId("privacy-page")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Privacy Policy" })).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`Version ${PRIVACY_VERSION}`))).toBeInTheDocument();
    expect(screen.getByText(/Effective/)).toBeInTheDocument();
    expect(screen.getByText(/DRAFT — pending legal review/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Terms of Service" })).toHaveAttribute(
      "href",
      "/terms",
    );
  });
});

describe("Privacy accessibility", () => {
  it("has no axe violations when rendered", async () => {
    const { container } = render(() => <TestRouter routes={[{ path: "/", component: Privacy }]} />);

    expect(await axe(container, axeConfig)).toHaveNoViolations();
  });
});
