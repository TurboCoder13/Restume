import { createRouter } from "@solidjs/router";
import { lazy } from "solid-js";

const Home = lazy(() => import("./pages/Home"));
const Account = lazy(() => import("./pages/Account"));
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));
const NotFound = lazy(() => import("./pages/NotFound"));
const DocEditor = lazy(() => import("./pages/DocEditor"));

/** The app's single router instance; render it with the root layout as its child. */
export const Router = createRouter({
  routes: [
    { path: "/", component: Home },
    { path: "/account", component: Account },
    { path: ["/terms", "/terms/"], component: Terms },
    { path: ["/privacy", "/privacy/"], component: Privacy },
    { path: "/edit/:id", component: DocEditor },
    { path: "*404", component: NotFound },
  ],
});
