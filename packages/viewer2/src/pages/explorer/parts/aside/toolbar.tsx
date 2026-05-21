import { useRef } from "react";
import {
  Group,
  Text,
  ActionIcon,
  Tooltip,
  Divider,
  useMantineColorScheme,
} from "@mantine/core";
import {
  IconEye,
  IconEyeOff,
  IconRefresh,
  IconUpload,
  IconDownload,
  IconPhoto,
  IconSun,
  IconMoon,
  IconCamera,
  IconArrowBackUp,
  IconArrowForwardUp,
} from "@tabler/icons-react";
import { useGraph } from "@ctx";
import {
  useShowAll,
  useHideAll,
  useDownloadSnapshot,
  useRestoreSnapshot,
  usePositionHistory,
} from "@ctx/hooks";

const Toolbar = ({ onReset }: { onReset: () => void }) => {
  const { nodes, hidden, cyRef } = useGraph();
  const { undoPosition, redoPosition, canUndo, canRedo } = usePositionHistory();
  const showAll = useShowAll();
  const hideAll = useHideAll();
  const downloadSnapshot = useDownloadSnapshot();
  const restoreSnapshot = useRestoreSnapshot();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { colorScheme, toggleColorScheme } = useMantineColorScheme();

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        restoreSnapshot(JSON.parse(evt.target!.result as string));
      } catch (err) {
        console.error("Failed to parse snapshot:", err);
      }
    };
    reader.readAsText(file);
  };

  const exportPng = () => {
    const cy = cyRef.current;
    if (!cy) return;
    const blob = cy.png({ output: "blob", full: true, scale: 2 }) as Blob;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "graph.png";
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyGraphToClipboard = async () => {
    const cy = cyRef.current;
    if (!cy) return;
    const blob = cy.png({ output: "blob", full: true, scale: 2 }) as Blob;
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
  };

  const visibleCount = nodes.length - hidden.size;

  return (
    <Group
      px="xs"
      py={4}
      gap={2}
      wrap="nowrap"
      style={{ borderBottom: "1px solid var(--mantine-color-default-border)" }}
    >
      <Text
        fz="xs"
        fw={600}
        style={{ marginRight: "auto", userSelect: "none" }}
      >
        ice-viewer
      </Text>

      <Text fz="xs" c="dimmed" style={{ whiteSpace: "nowrap" }}>
        {visibleCount}&thinsp;/&thinsp;{nodes.length}
      </Text>

      <Divider orientation="vertical" mx={2} />

      <Tooltip label="Show all" withArrow openDelay={400}>
        <ActionIcon variant="subtle" size="sm" onClick={showAll}>
          <IconEye size={14} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="Hide all" withArrow openDelay={400}>
        <ActionIcon variant="subtle" size="sm" onClick={hideAll}>
          <IconEyeOff size={14} />
        </ActionIcon>
      </Tooltip>

      <Divider orientation="vertical" mx={2} />

      <Tooltip label="Deshacer movimiento" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={!canUndo}
          onClick={undoPosition}
        >
          <IconArrowBackUp size={14} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="Rehacer movimiento" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={!canRedo}
          onClick={redoPosition}
        >
          <IconArrowForwardUp size={14} />
        </ActionIcon>
      </Tooltip>

      <Divider orientation="vertical" mx={2} />

      <Tooltip label="Upload snapshot" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
        >
          <IconUpload size={14} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="Download snapshot" withArrow openDelay={400}>
        <ActionIcon variant="subtle" size="sm" onClick={downloadSnapshot}>
          <IconDownload size={14} />
        </ActionIcon>
      </Tooltip>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        style={{ display: "none" }}
        onChange={handleUpload}
      />

      <Divider orientation="vertical" mx={2} />

      <Tooltip label="Export PNG" withArrow openDelay={400}>
        <ActionIcon variant="subtle" size="sm" onClick={exportPng}>
          <IconPhoto size={14} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="Copiar grafo como imagen" withArrow openDelay={400}>
        <ActionIcon variant="subtle" size="sm" onClick={copyGraphToClipboard}>
          <IconCamera size={14} />
        </ActionIcon>
      </Tooltip>

      <Divider orientation="vertical" mx={2} />

      <Tooltip label="Reset graph" withArrow openDelay={400}>
        <ActionIcon variant="subtle" size="sm" onClick={onReset}>
          <IconRefresh size={14} />
        </ActionIcon>
      </Tooltip>

      <Tooltip
        label={colorScheme === "dark" ? "Light mode" : "Dark mode"}
        withArrow
        openDelay={400}
      >
        <ActionIcon
          variant="subtle"
          size="sm"
          onClick={() => toggleColorScheme()}
        >
          {colorScheme === "dark" ? (
            <IconSun size={14} />
          ) : (
            <IconMoon size={14} />
          )}
        </ActionIcon>
      </Tooltip>
    </Group>
  );
};

export default Toolbar;
