import { useState, useCallback, useRef } from "react";
import { GraphProvider } from "@ctx";
import Aside from "./parts/aside";
import Content from "./parts/content";
import initData from "../../../data/graph-init.json";

const MIN_WIDTH = 280;
const MAX_WIDTH = 900;
const DEFAULT_WIDTH = 480;

const ExplorerPage = () => {
  const [key, setKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [asideWidth, setAsideWidth] = useState(DEFAULT_WIDTH);
  const isResizing = useRef(false);
  const startX = useRef(0);
  const startWidth = useRef(0);

  const handleNodeClick = useCallback((id: string) => setSelectedId(id), []);

  const handleReset = useCallback(() => {
    setSelectedId(null);
    setKey((k) => k + 1);
  }, []);

  const handleResizeStart = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      isResizing.current = true;
      startX.current = e.clientX;
      startWidth.current = asideWidth;

      const onMove = (mv: MouseEvent) => {
        if (!isResizing.current) return;
        const delta = startX.current - mv.clientX; // drag left → wider
        setAsideWidth(
          Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, startWidth.current + delta)),
        );
      };
      const onUp = () => {
        isResizing.current = false;
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
      };
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    },
    [asideWidth],
  );

  return (
    <GraphProvider key={key} initData={initData as never}>
      <div style={{ display: "flex", height: "100dvh", overflow: "hidden" }}>
        {/* ── canvas ── */}
        <div style={{ flex: 1, overflow: "hidden" }}>
          <Content onNodeClick={handleNodeClick} />
        </div>

        {/* ── resize handle ── */}
        <div
          onMouseDown={handleResizeStart}
          style={{
            width: 4,
            cursor: "col-resize",
            flexShrink: 0,
            background: "var(--mantine-color-default-border)",
            transition: "background 0.15s",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLDivElement).style.background =
              "var(--mantine-color-blue-5)";
          }}
          onMouseLeave={(e) => {
            if (!isResizing.current)
              (e.currentTarget as HTMLDivElement).style.background =
                "var(--mantine-color-default-border)";
          }}
        />

        {/* ── aside ── */}
        <div
          style={{
            width: asideWidth,
            flexShrink: 0,
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            borderLeft: "1px solid var(--mantine-color-default-border)",
          }}
        >
          <Aside
            selectedId={selectedId}
            onSelect={setSelectedId}
            onReset={handleReset}
          />
        </div>
      </div>
    </GraphProvider>
  );
};

export default ExplorerPage;
