import {
  NavLink,
  Navigate,
  Outlet,
  RouterProvider,
  createHashRouter,
} from "react-router-dom";
import { useState } from "react";
import ResponsesPage from "./pages/ResponsesPage";
import ResultsPage from "./pages/ResultsPage";
import ComparisonsPage from "./pages/ComparisonsPage";

export type AdminOutletContext = {
  reloadTick: number;
};

const AdminShell = () => {
  const [reloadTick, setReloadTick] = useState(0);

  return (
    <main className="app-shell">
      <header>
        <nav className="top-nav">
          <NavLink
            to="/responses"
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            Respuestas
          </NavLink>
          <NavLink
            to="/results"
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            Resultados
          </NavLink>
          <NavLink
            to="/comparisons"
            className={({ isActive }) => (isActive ? "active" : "")}
          >
            Comparaciones
          </NavLink>
          <button
            type="button"
            className="reload-data-btn"
            onClick={() => setReloadTick((value) => value + 1)}
          >
            Reload data
          </button>
        </nav>
      </header>
      <Outlet context={{ reloadTick }} />
    </main>
  );
};

const router = createHashRouter([
  {
    path: "/",
    element: <AdminShell />,
    children: [
      {
        index: true,
        element: <Navigate to="/responses" replace />,
      },
      {
        path: "responses",
        element: <ResponsesPage />,
      },
      {
        path: "results",
        element: <ResultsPage />,
      },
      {
        path: "comparisons",
        element: <ComparisonsPage />,
      },
      {
        path: "*",
        element: <Navigate to="/responses" replace />,
      },
    ],
  },
]);

export const AdminRouter = () => {
  return <RouterProvider router={router} />;
};
