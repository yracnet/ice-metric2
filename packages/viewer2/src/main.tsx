import { StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { Fallback, Main } from "./app.tsx";
import { BrowserRouter } from "react-router";
import { MantineProvider, createTheme } from "@mantine/core";
import "@mantine/core/styles.css";

const theme = createTheme({});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MantineProvider theme={theme} defaultColorScheme="light">
      <BrowserRouter>
        <Suspense fallback={<Fallback />}>
          <Main />
        </Suspense>
      </BrowserRouter>
    </MantineProvider>
  </StrictMode>,
);
