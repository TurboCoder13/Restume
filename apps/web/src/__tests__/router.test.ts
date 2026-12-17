import { describe, expect, it } from "vitest";
import { Router } from "../router";

/** The pattern of the route the app router resolves `url` to (leaf match). */
function leafPattern(url: string): string | undefined {
  return Router.match(url).at(-1)?.pattern;
}

describe("app router", () => {
  it.each([
    ["/", "/"],
    ["/account", "/account"],
    ["/terms", "/terms"],
    ["/terms/", "/terms"],
    ["/privacy", "/privacy"],
    ["/privacy/", "/privacy"],
    ["/edit/abc-123", "/edit/:id"],
  ])("routes %s to the %s page", (url, pattern) => {
    expect(leafPattern(url)?.replace(/\/$/, "") || "/").toBe(pattern);
  });

  it("passes the resume id of an editor route as a param", () => {
    expect(Router.match("/edit/abc-123").at(-1)?.params).toEqual({ id: "abc-123" });
  });

  it("sends unknown paths to the not-found page", () => {
    expect(leafPattern("/nope/missing")).toMatch(/^\/?\*404$/);
  });

  it("lazy-loads a page component for every route", async () => {
    // Each route component is a lazy page; preloading proves the import path
    // resolves to a module whose default export is a component.
    for (const route of Router.routes) {
      const page = route.component as { preload?: () => Promise<{ default: unknown }> };
      expect(typeof page.preload).toBe("function");
      const module = await page.preload?.();
      expect(typeof module?.default).toBe("function");
    }
  });
});
