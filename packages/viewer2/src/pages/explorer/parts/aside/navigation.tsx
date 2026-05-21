import {
  ScrollArea,
  Table,
  Text,
  Checkbox,
  Group,
  NumberInput,
  Button,
  ActionIcon,
} from "@mantine/core";
import { useCallback, useState } from "react";
import { IconArrowRight } from "@tabler/icons-react";
import { useGraph } from "@ctx";
import { useToggleHidden, getChildIds, usePositionHistory } from "@ctx/hooks";
import type { GraphNode, PositionMap } from "@ctx";
import { getDescendantIds, showChildrenPlus } from "./layout/showChildrenPlus";

const DEFAULT_SPACING_X = 250;
const DEFAULT_SPACING_Y = 200;

const Navigation = ({
  selectedId,
  onSelect,
}: {
  selectedId: string | null;
  onSelect: (id: string) => void;
}) => {
  const { nodes, edges, hidden, cyRef, setSelected } = useGraph();
  const toggleHidden = useToggleHidden();
  const { setPositionWithHistory } = usePositionHistory();
  const [spacingX, setSpacingX] = useState(DEFAULT_SPACING_X);
  const [spacingY, setSpacingY] = useState(DEFAULT_SPACING_Y);

  const layoutChildrenAt = useCallback(
    (
      base: PositionMap,
      persistedBase: PositionMap,
      parentPos: { x: number; y: number },
      childIds: string[],
    ): PositionMap => {
      const next = { ...base };

      const movableChildIds = childIds.filter((cid) => {
        const node = nodes.find((n) => n.id === cid);
        const isClass = node?.type === "class";
        const hasPersistedPos = !!persistedBase[cid];
        return !(isClass && hasPersistedPos);
      });

      const n = movableChildIds.length;
      if (n === 0) return next;

      if (n === 1) {
        next[movableChildIds[0]] = {
          x: parentPos.x + spacingX,
          y: parentPos.y,
        };
        return next;
      }

      movableChildIds.forEach((cid, i) => {
        next[cid] = {
          x: parentPos.x + spacingX,
          y: parentPos.y + (i - (n - 1) / 2) * spacingY,
        };
      });
      return next;
    },
    [nodes, spacingX, spacingY],
  );

  const arrangeChildrenOf = useCallback(
    (parentId: string, childIds: string[]) => {
      if (childIds.length === 0) return;

      setPositionWithHistory((prev) => {
        const cy = cyRef.current;
        const liveParent = cy?.getElementById(parentId);
        const parentPos =
          (liveParent && liveParent.length
            ? (liveParent.position() as { x: number; y: number })
            : prev[parentId]) ??
          (liveParent && liveParent.length
            ? (liveParent.position() as { x: number; y: number })
            : { x: 0, y: 0 });
        return layoutChildrenAt(prev, prev, parentPos, childIds);
      });
    },
    [setPositionWithHistory, cyRef, layoutChildrenAt],
  );

  const handleToggle = useCallback(
    (id: string) => {
      const isCurrentlyHidden = hidden.has(id);
      toggleHidden(id);

      if (!selectedId) return;

      const allChildren = getChildIds(selectedId, edges);

      // Compute visible children AFTER this toggle
      const newVisible = isCurrentlyHidden
        ? allChildren.filter((cid) => cid === id || !hidden.has(cid))
        : allChildren.filter((cid) => cid !== id && !hidden.has(cid));
      arrangeChildrenOf(selectedId, newVisible);
    },
    [hidden, toggleHidden, selectedId, edges, arrangeChildrenOf],
  );

  const handleShowAllChildren = useCallback(
    (parentId: string) => {
      const childIds = getChildIds(parentId, edges);
      if (childIds.length === 0) return;

      // Ensure the row node itself is visible as the parent anchor.
      if (hidden.has(parentId)) toggleHidden(parentId);

      childIds.forEach((cid) => {
        if (hidden.has(cid)) toggleHidden(cid);
      });

      arrangeChildrenOf(parentId, childIds);
    },
    [edges, hidden, toggleHidden, arrangeChildrenOf],
  );

  const handleShowAllChildrenRecursive = useCallback(
    (parentId: string) => {
      if (hidden.has(parentId)) toggleHidden(parentId);

      const allDesc = getDescendantIds(parentId, edges);

      if (allDesc.length === 0) return;

      allDesc.forEach((id) => {
        if (hidden.has(id)) toggleHidden(id);
      });

      setPositionWithHistory((prev) => {
        const cy = cyRef.current;
        let next = { ...prev };

        // 1) Place level-1 child (row node) relative to the currently selected graph parent.
        if (selectedId) {
          const selectedLive = cy?.getElementById(selectedId);
          const selectedPos = (selectedLive && selectedLive.length
            ? (selectedLive.position() as { x: number; y: number })
            : next[selectedId]) ??
            prev[selectedId] ?? { x: 0, y: 0 };

          const level1Children = getChildIds(selectedId, edges);
          const level1VisibleAfter = level1Children.filter(
            (cid) => cid === parentId || !hidden.has(cid),
          );

          const beforeLevel1Pos = new Map<string, { x: number; y: number }>();
          level1VisibleAfter.forEach((cid) => {
            const p = next[cid] ?? prev[cid];
            if (p) beforeLevel1Pos.set(cid, { x: p.x, y: p.y });
          });

          next = layoutChildrenAt(next, prev, selectedPos, level1VisibleAfter);

          // If level-1 siblings move, drag their existing descendant subtrees by same delta.
          level1VisibleAfter.forEach((cid) => {
            const before = beforeLevel1Pos.get(cid);
            const after = next[cid] ?? prev[cid];
            if (!before || !after) return;

            const dxMove = after.x - before.x;
            const dyMove = after.y - before.y;
            if (dxMove === 0 && dyMove === 0) return;

            const desc = getDescendantIds(cid, edges);
            desc.forEach((did) => {
              const base = next[did] ?? prev[did];
              if (!base) return;
              next[did] = { x: base.x + dxMove, y: base.y + dyMove };
            });
          });
        }

        // 2) Place descendants recursively relative to level-1 node (already positioned above).
        const parentLive = cy?.getElementById(parentId);
        const parentPosition = next[parentId] ??
          (parentLive && parentLive.length
            ? (parentLive.position() as { x: number; y: number })
            : prev[parentId]) ?? { x: 0, y: 0 };

        return showChildrenPlus({
          nodes,
          edges,
          parentId,
          parentPosition,
          dx: spacingX,
          dy: spacingY,
          prevPosition: next,
        }).nextPosition;
      });
    },
    [
      hidden,
      toggleHidden,
      edges,
      setPositionWithHistory,
      cyRef,
      selectedId,
      layoutChildrenAt,
      nodes,
      spacingX,
      spacingY,
    ],
  );

  const handleApplySpacing = useCallback(() => {
    if (!selectedId) return;
    const visibleChildren = getChildIds(selectedId, edges).filter(
      (cid) => !hidden.has(cid),
    );
    arrangeChildrenOf(selectedId, visibleChildren);
  }, [selectedId, edges, hidden, arrangeChildrenOf]);

  const handleNavigate = useCallback(
    (id: string) => {
      onSelect(id);

      const cy = cyRef.current;
      if (!cy) return;

      const node = cy.getElementById(id);
      if (!node || !node.length) return;

      cy.$(":selected").unselect();
      node.select();
      setSelected(new Set([id]));

      cy.animate({
        center: { eles: node },
        zoom: Math.max(cy.zoom(), 1.1),
        duration: 220,
      });
    },
    [onSelect, cyRef, setSelected],
  );

  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));

  const rowIds = selectedId
    ? getChildIds(selectedId, edges)
    : nodes.filter((n) => edges.every((e) => e.to !== n.id)).map((n) => n.id);

  if (rowIds.length === 0)
    return (
      <Text fz="xs" c="dimmed" p="xs">
        No nodes to display.
      </Text>
    );

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <Group
        px="xs"
        py={6}
        gap="xs"
        style={{
          borderBottom: "1px solid var(--mantine-color-default-border)",
        }}
      >
        <NumberInput
          label="Dist X"
          size="xs"
          min={20}
          step={10}
          clampBehavior="strict"
          value={spacingX}
          onChange={(v) => {
            const num = typeof v === "number" ? v : parseFloat(String(v));
            if (!Number.isNaN(num)) setSpacingX(Math.max(20, Math.round(num)));
          }}
          style={{ width: 100 }}
        />
        <NumberInput
          label="Dist Y"
          size="xs"
          min={20}
          step={10}
          clampBehavior="strict"
          value={spacingY}
          onChange={(v) => {
            const num = typeof v === "number" ? v : parseFloat(String(v));
            if (!Number.isNaN(num)) setSpacingY(Math.max(20, Math.round(num)));
          }}
          style={{ width: 100 }}
        />
        <Button size="xs" variant="filled" onClick={handleApplySpacing}>
          Aplicar
        </Button>
      </Group>

      <ScrollArea h="100%">
        <Table
          fz="xs"
          styles={{ th: { padding: "3px 8px" }, td: { padding: "3px 8px" } }}
        >
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Label</Table.Th>
              <Table.Th>Type</Table.Th>
              <Table.Th style={{ width: 60 }}>Hijos</Table.Th>
              <Table.Th style={{ width: 32 }}>Vis</Table.Th>
              <Table.Th style={{ width: 40 }}>{"->"}</Table.Th>
              <Table.Th style={{ width: 180 }}>Acciones</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rowIds.map((id) => {
              const node = nodeById[id] as GraphNode | undefined;
              if (!node) return null;
              const childCount = getChildIds(id, edges).length;
              return (
                <Table.Tr key={id}>
                  <Table.Td>{node.label}</Table.Td>
                  <Table.Td>{node.type}</Table.Td>
                  <Table.Td>{childCount}</Table.Td>
                  <Table.Td>
                    <Checkbox
                      size="xs"
                      checked={!hidden.has(id)}
                      onChange={() => handleToggle(id)}
                    />
                  </Table.Td>
                  <Table.Td>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      onClick={() => handleNavigate(id)}
                      aria-label="Navegar al nodo"
                    >
                      <IconArrowRight size={14} />
                    </ActionIcon>
                  </Table.Td>
                  <Table.Td>
                    <Group gap={4} wrap="nowrap">
                      <Button
                        size="xs"
                        variant="light"
                        onClick={() => handleShowAllChildren(id)}
                      >
                        Mostrar hijos
                      </Button>
                      <Button
                        size="xs"
                        variant="outline"
                        onClick={() => handleShowAllChildrenRecursive(id)}
                      >
                        Mostrar hijos+
                      </Button>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </ScrollArea>
    </div>
  );
};

export default Navigation;
