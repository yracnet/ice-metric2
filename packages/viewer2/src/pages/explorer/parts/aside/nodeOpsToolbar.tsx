import { useState } from "react";
import {
  Group,
  Badge,
  ActionIcon,
  Tooltip,
  Divider,
  NumberInput,
} from "@mantine/core";
import {
  IconLayoutAlignLeft,
  IconLayoutAlignRight,
  IconLayoutAlignTop,
  IconLayoutAlignBottom,
  IconFlipHorizontal,
  IconFlipVertical,
  IconCircles,
  IconArrowAutofitWidth,
  IconArrowAutofitHeight,
  IconPlus,
  IconMinus,
  IconArrowNarrowLeft,
  IconArrowNarrowRight,
  IconArrowNarrowUp,
  IconArrowNarrowDown,
} from "@tabler/icons-react";
import { useGraph } from "@ctx";
import { usePositionHistory } from "@ctx/hooks";

const NodeOpsToolbar = () => {
  const { nodes, edges, selected, cyRef } = useGraph();
  const { position, setPositionWithHistory } = usePositionHistory();
  const [spacing, setSpacing] = useState(150);

  const rows =
    selected.size > 0 ? nodes.filter((n) => selected.has(n.id)) : nodes;

  const snapshot = (): Record<string, { x: number; y: number }> => {
    const cy = cyRef.current;
    const live: Record<string, { x: number; y: number }> = {};
    if (cy)
      cy.nodes().forEach((n: any) => (live[n.id()] = { ...n.position() }));
    return live;
  };

  const align = (axis: "x" | "y", edge: "min" | "max") => {
    if (rows.length === 0) return;
    const live = snapshot();
    const get = (id: string) => live[id] ?? position[id] ?? { x: 0, y: 0 };
    const vals = rows.map((n) => get(n.id)[axis]);
    const target = edge === "min" ? Math.min(...vals) : Math.max(...vals);
    setPositionWithHistory((prev) => {
      const next = { ...prev };
      rows.forEach((n) => {
        next[n.id] = { ...get(n.id), [axis]: target };
      });
      return next;
    });
  };

  const distribute = (axis: "x" | "y") => {
    if (rows.length < 2) return;
    const live = snapshot();
    const get = (id: string) => live[id] ?? position[id] ?? { x: 0, y: 0 };
    const sorted = [...rows].sort((a, b) => get(a.id)[axis] - get(b.id)[axis]);
    const origin = get(sorted[0].id)[axis];
    setPositionWithHistory((prev) => {
      const next = { ...prev };
      sorted.forEach((n, i) => {
        next[n.id] = { ...get(n.id), [axis]: Math.round(origin + i * spacing) };
      });
      return next;
    });
  };

  const arrangeCircle = () => {
    if (rows.length < 2) return;
    const live = snapshot();
    const get = (id: string) => live[id] ?? position[id] ?? { x: 0, y: 0 };
    const ids = new Set(rows.map((n) => n.id));
    const degree: Record<string, number> = Object.fromEntries(
      rows.map((n) => [n.id, 0]),
    );
    edges.forEach((e) => {
      if (ids.has(e.from) && ids.has(e.to)) {
        degree[e.from]++;
        degree[e.to]++;
      }
    });
    const hubId = rows.reduce((a, b) =>
      degree[a.id] >= degree[b.id] ? a : b,
    ).id;
    const cx = rows.reduce((s, n) => s + get(n.id).x, 0) / rows.length;
    const cy = rows.reduce((s, n) => s + get(n.id).y, 0) / rows.length;
    const satellites = rows.filter((n) => n.id !== hubId);
    const step = (2 * Math.PI) / satellites.length;
    setPositionWithHistory((prev) => {
      const next = {
        ...prev,
        [hubId]: { x: Math.round(cx), y: Math.round(cy) },
      };
      satellites.forEach((n, i) => {
        next[n.id] = {
          x: Math.round(cx + spacing * Math.cos(step * i - Math.PI / 2)),
          y: Math.round(cy + spacing * Math.sin(step * i - Math.PI / 2)),
        };
      });
      return next;
    });
  };

  const mirrorSelection = (axis: "x" | "y") => {
    const selectedRows = nodes.filter((n) => selected.has(n.id));
    if (selectedRows.length < 2) return;

    const live = snapshot();
    const get = (id: string) => live[id] ?? position[id] ?? { x: 0, y: 0 };
    const coords = selectedRows.map((n) => get(n.id)[axis]);
    const min = Math.min(...coords);
    const max = Math.max(...coords);
    const center = (min + max) / 2;

    setPositionWithHistory((prev) => {
      const next = { ...prev };
      selectedRows.forEach((n) => {
        const base = get(n.id);
        next[n.id] = {
          ...base,
          [axis]: Math.round(2 * center - base[axis]),
        };
      });
      return next;
    });
  };

  const moveSelectedBy = (dx: number, dy: number) => {
    const selectedRows = nodes.filter((n) => selected.has(n.id));
    if (selectedRows.length < 1) return;

    const live = snapshot();
    const get = (id: string) => live[id] ?? position[id] ?? { x: 0, y: 0 };

    setPositionWithHistory((prev) => {
      const next = { ...prev };
      selectedRows.forEach((n) => {
        const base = get(n.id);
        next[n.id] = {
          x: Math.round(base.x + dx),
          y: Math.round(base.y + dy),
        };
      });
      return next;
    });
  };

  const disabled = rows.length < 2;
  const moveDisabled = selected.size < 1;
  const mirrorDisabled = selected.size < 2;
  const spacingMin = 40;
  const spacingMax = 600;

  const changeSpacing = (delta: number) => {
    setSpacing((prev) =>
      Math.max(spacingMin, Math.min(spacingMax, prev + delta)),
    );
  };

  return (
    <Group
      px="xs"
      py={4}
      gap={2}
      wrap="nowrap"
      style={{
        borderBottom: "1px solid var(--mantine-color-default-border)",
      }}
    >
      {selected.size > 0 && (
        <Badge size="xs" variant="light" mr={4}>
          {selected.size} selected
        </Badge>
      )}
      <Tooltip label="Mover izquierda (-10px X)" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={moveDisabled}
          onClick={() => moveSelectedBy(-10, 0)}
        >
          <IconArrowNarrowLeft size={14} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="Mover arriba (-10px Y)" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={moveDisabled}
          onClick={() => moveSelectedBy(0, -10)}
        >
          <IconArrowNarrowUp size={14} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="Mover abajo (+10px Y)" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={moveDisabled}
          onClick={() => moveSelectedBy(0, 10)}
        >
          <IconArrowNarrowDown size={14} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="Mover derecha (+10px X)" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={moveDisabled}
          onClick={() => moveSelectedBy(10, 0)}
        >
          <IconArrowNarrowRight size={14} />
        </ActionIcon>
      </Tooltip>
      <Divider orientation="vertical" mx={2} />
      <Tooltip label="Align left" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={disabled}
          onClick={() => align("x", "min")}
        >
          <IconLayoutAlignLeft size={14} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="Align right" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={disabled}
          onClick={() => align("x", "max")}
        >
          <IconLayoutAlignRight size={14} />
        </ActionIcon>
      </Tooltip>
      <Divider orientation="vertical" mx={2} />
      <Tooltip label="Align top" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={disabled}
          onClick={() => align("y", "min")}
        >
          <IconLayoutAlignTop size={14} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="Align bottom" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={disabled}
          onClick={() => align("y", "max")}
        >
          <IconLayoutAlignBottom size={14} />
        </ActionIcon>
      </Tooltip>
      <Divider orientation="vertical" mx={2} />
      <Tooltip label="Distribute horizontally" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={disabled}
          onClick={() => distribute("x")}
        >
          <IconArrowAutofitWidth size={14} />
        </ActionIcon>
      </Tooltip>
      <Tooltip label="Distribute vertically" withArrow openDelay={400}>
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={disabled}
          onClick={() => distribute("y")}
        >
          <IconArrowAutofitHeight size={14} />
        </ActionIcon>
      </Tooltip>
      <Divider orientation="vertical" mx={2} />
      <Tooltip
        label="Invertir horizontal (espejo en eje X del grupo seleccionado)"
        withArrow
        openDelay={400}
      >
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={mirrorDisabled}
          onClick={() => mirrorSelection("x")}
        >
          <IconFlipVertical size={14} />
        </ActionIcon>
      </Tooltip>
      <Tooltip
        label="Invertir vertical (espejo en eje Y del grupo seleccionado)"
        withArrow
        openDelay={400}
      >
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={mirrorDisabled}
          onClick={() => mirrorSelection("y")}
        >
          <IconFlipHorizontal size={14} />
        </ActionIcon>
      </Tooltip>
      <Divider orientation="vertical" mx={2} />
      <Tooltip
        label="Arrange in circle (hub at center)"
        withArrow
        openDelay={400}
      >
        <ActionIcon
          variant="subtle"
          size="sm"
          disabled={disabled}
          onClick={arrangeCircle}
        >
          <IconCircles size={14} />
        </ActionIcon>
      </Tooltip>
      <Divider orientation="vertical" mx={2} />
      <ActionIcon
        variant="subtle"
        size="sm"
        disabled={disabled || spacing <= spacingMin}
        onClick={() => changeSpacing(-10)}
      >
        <IconMinus size={14} />
      </ActionIcon>
      <NumberInput
        size="xs"
        hideControls
        value={spacing}
        onChange={(v) => {
          const n = typeof v === "number" ? v : parseFloat(String(v));
          if (isNaN(n)) return;
          setSpacing(
            Math.max(spacingMin, Math.min(spacingMax, Math.round(n / 10) * 10)),
          );
        }}
        disabled={disabled}
        step={10}
        min={spacingMin}
        max={spacingMax}
        styles={{ input: { width: 62, height: 22, textAlign: "center" } }}
      />
      <ActionIcon
        variant="subtle"
        size="sm"
        disabled={disabled || spacing >= spacingMax}
        onClick={() => changeSpacing(10)}
      >
        <IconPlus size={14} />
      </ActionIcon>
    </Group>
  );
};

export default NodeOpsToolbar;
