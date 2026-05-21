import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/index.tsx";
import { Code } from "./code/index.jsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
    <Code />
  </StrictMode>,
);
