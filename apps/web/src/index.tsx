import { render } from "@solidjs/web";
import App from "./App";
import { Router } from "./router";
import "./index.css";

const root = document.getElementById("root");

if (!root) {
  throw new Error("Root element not found");
}

render(() => <Router>{(props) => <App>{props.children}</App>}</Router>, root);
