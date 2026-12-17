import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@solidjs/testing-library";
import * as ToastPrimitive from "@kobalte/core/toast";
import { toast, ToastRegion } from "../Toast";

/** The toast `<li role="status">` whose text includes `description`. */
async function findToast(description: string): Promise<HTMLElement> {
  const text = await screen.findByText(description);
  const item = text.closest<HTMLElement>('[role="status"]');
  if (!item) throw new Error(`no toast wraps "${description}"`);
  return item;
}

describe("toast", () => {
  afterEach(() => {
    ToastPrimitive.toaster.clear();
  });

  it.each([
    ["success", "Saved"],
    ["error", "Failed to save"],
    ["warning", "Storage almost full"],
    ["info", "New resume created"],
  ] as const)("shows a %s toast with its title and description", async (variant, description) => {
    render(() => <ToastRegion />);

    toast[variant](description, `${variant} title`);

    const item = await findToast(description);
    expect(within(item).getByText(`${variant} title`)).toBeInTheDocument();
    expect(within(item).getByRole("button", { name: "Dismiss" })).toBeInTheDocument();
  });

  it("omits the title when none is given", async () => {
    render(() => <ToastRegion />);

    toast.info("Untitled notice");

    const item = await findToast("Untitled notice");
    expect(item.querySelector(".font-semibold")).toBeNull();
  });

  it("runs the action and then dismisses the toast", async () => {
    const onClick = vi.fn();
    render(() => <ToastRegion />);

    toast.warning("Version conflict", "Reload required", { label: "Reload", onClick });

    const item = await findToast("Version conflict");
    fireEvent.click(within(item).getByRole("button", { name: "Reload" }));

    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByText("Version conflict")).not.toBeInTheDocument());
  });

  it("dismisses the toast even when the action throws", async () => {
    const failure = new Error("action failed");
    const onClick = vi.fn(() => Promise.reject(failure));
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    render(() => <ToastRegion />);

    toast.error("Could not sync", undefined, { label: "Retry", onClick });

    const item = await findToast("Could not sync");
    fireEvent.click(within(item).getByRole("button", { name: "Retry" }));

    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByText("Could not sync")).not.toBeInTheDocument());
    await waitFor(() => expect(unhandled).toHaveBeenCalledWith(failure, expect.anything()));
    process.off("unhandledRejection", unhandled);
  });

  it("closes from the dismiss button", async () => {
    render(() => <ToastRegion />);

    toast.success("Exported PDF");

    const item = await findToast("Exported PDF");
    fireEvent.click(within(item).getByRole("button", { name: "Dismiss" }));

    await waitFor(() => expect(screen.queryByText("Exported PDF")).not.toBeInTheDocument());
  });
});
