import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import SurveyPage from "./pages/SurveyPage";
import "./shared/styles.scss";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <main className="app-shell">
      <SurveyPage />
    </main>
  </StrictMode>,
);
