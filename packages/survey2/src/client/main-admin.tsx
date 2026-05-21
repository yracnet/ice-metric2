import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AdminRouter } from "./appRouter";
import "./shared/styles.scss";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AdminRouter />
  </StrictMode>,
);
