import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import SurveyPage from "./pages/SurveyPage";
import SurveyPrintPage from "./pages/SurveyPrintPage";
import "./shared/styles.scss";

const params = new URLSearchParams(window.location.search);
const isPrintMdView = params.get("view") === "print-md";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {isPrintMdView ? (
      <SurveyPrintPage />
    ) : (
      <main className="app-shell">
        <SurveyPage />
      </main>
    )}
  </StrictMode>,
);
