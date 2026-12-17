import { createRouter, type RouteDefinition, type RouterHistory } from "@solidjs/router";
import type { JSX } from "@solidjs/web";
import { untrack } from "solid-js";

export interface TestRouterProps {
  /** The route table for this test. */
  routes: RouteDefinition[];
  /** History adapter; defaults to browser history (jsdom's `window.location`). */
  history?: RouterHistory;
}

/**
 * Mount a router for one test.
 *
 * Router 2 builds the route table once, with `createRouter`, instead of
 * reading `<Route>` children. A test router is created per mount, so the
 * props are read once on purpose: the table never changes during a test.
 */
export function TestRouter(props: TestRouterProps): JSX.Element {
  const Router = untrack(() => createRouter({ routes: props.routes, history: props.history }));
  return <Router />;
}
