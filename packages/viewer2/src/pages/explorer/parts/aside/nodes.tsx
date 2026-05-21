import { useMemo, useRef, useState } from "react";
import {
  ScrollArea,
  Table,
  TextInput,
  Text,
  Badge,
  Checkbox,
  Group,
  Tooltip,
  ActionIcon,
} from "@mantine/core";
import {
  IconArrowUp,
  IconArrowDown,
  IconArrowsUpDown,
} from "@tabler/icons-react";
import { useGraph } from "@ctx";
import type { GraphEdge } from "@ctx";

const METHOD_TYPES = new Set(["method", "method-private"]);

const edgeSignature = (e: GraphEdge): string => `${e.type}:${e.from}->${e.to}`;

const dedupeEdges = (edges: GraphEdge[]): GraphEdge[] => {
  const seen = new Set<string>();
  const out: GraphEdge[] = [];
  edges.forEach((e) => {
    const key = edgeSignature(e);
    if (seen.has(key)) return;
    seen.add(key);
    out.push(e);
  });
  return out;
};

const collapseMethodCallsToClasses = (
  edges: GraphEdge[],
  methodIds: Set<string>,
): GraphEdge[] => {
  const methodToClass = new Map<string, string>();
  edges.forEach((e) => {
    if (e.type === "member" && methodIds.has(e.from))
      methodToClass.set(e.from, e.to);
  });

  const links = edges
    .filter((e) => e.type === "call" && methodIds.has(e.to))
    .map((e) => ({
      from: e.from,
      method: e.to,
      classId: methodToClass.get(e.to),
      sourceEdge: e,
    }))
    .filter(
      (
        l,
      ): l is {
        from: string;
        method: string;
        classId: string;
        sourceEdge: GraphEdge;
      } => Boolean(l.classId),
    );

  const edgeToDelete = new Set<string>(
    links.map((l) => edgeSignature(l.sourceEdge)),
  );
  const keptEdges = edges.filter((e) => !edgeToDelete.has(edgeSignature(e)));

  const existing = new Set(keptEdges.map(edgeSignature));
  const added: GraphEdge[] = [];

  links.forEach((l) => {
    const edge = { ...l.sourceEdge, to: l.classId };
    const key = edgeSignature(edge);
    if (existing.has(key)) return;
    existing.add(key);
    added.push(edge);
  });

  return dedupeEdges([...keptEdges, ...added]);
};

const collapseMethodCallsFromClasses = (
  edges: GraphEdge[],
  methodIds: Set<string>,
): GraphEdge[] => {
  const methodToClass = new Map<string, string>();
  edges.forEach((e) => {
    if (e.type === "member" && methodIds.has(e.from))
      methodToClass.set(e.from, e.to);
  });

  const links = edges
    .filter((e) => e.type === "call" && methodIds.has(e.from))
    .map((e) => ({
      method: e.from,
      to: e.to,
      classId: methodToClass.get(e.from),
      sourceEdge: e,
    }))
    .filter(
      (
        l,
      ): l is {
        method: string;
        to: string;
        classId: string;
        sourceEdge: GraphEdge;
      } => Boolean(l.classId),
    );

  const edgeToDelete = new Set<string>(
    links.map((l) => edgeSignature(l.sourceEdge)),
  );
  const keptEdges = edges.filter((e) => !edgeToDelete.has(edgeSignature(e)));

  const existing = new Set(keptEdges.map(edgeSignature));
  const added: GraphEdge[] = [];

  links.forEach((l) => {
    const edge = { ...l.sourceEdge, from: l.classId };
    const key = edgeSignature(edge);
    if (existing.has(key)) return;
    existing.add(key);
    added.push(edge);
  });

  return dedupeEdges([...keptEdges, ...added]);
};

const collapseMethodCallsIterative = (
  edges: GraphEdge[],
  methodIds: Set<string>,
): GraphEdge[] => {
  let currentEdges = dedupeEdges(edges);
  let previousSignature = "";

  while (true) {
    const signature = currentEdges.map(edgeSignature).sort().join("|");
    if (signature === previousSignature) break;
    previousSignature = signature;
    currentEdges = collapseMethodCallsToClasses(currentEdges, methodIds);
    currentEdges = collapseMethodCallsFromClasses(currentEdges, methodIds);
  }

  return currentEdges;
};

const Nodes = () => {
  const { nodes, edges, setEdges, hidden, setHidden, selected } = useGraph();
  const [filter, setFilter] = useState("");
  const [collapseMethods, setCollapseMethods] = useState(false);
  const collapseBackupRef = useRef<{
    edges: GraphEdge[];
    hidden: Set<string>;
  } | null>(null);

  const methodIds = useMemo(
    () =>
      new Set(
        nodes
          .filter((n) => METHOD_TYPES.has((n.type ?? "").toString()))
          .map((n) => n.id),
      ),
    [nodes],
  );

  const onToggleCollapse = (checked: boolean) => {
    setCollapseMethods(checked);

    if (checked) {
      if (!collapseBackupRef.current) {
        collapseBackupRef.current = {
          edges: edges.map((e) => ({ ...e })),
          hidden: new Set(hidden),
        };
      }

      const nextEdges = collapseMethodCallsIterative(edges, methodIds);
      setEdges(nextEdges);
      setHidden((prev) => {
        const next = new Set(prev);
        methodIds.forEach((id) => next.add(id));
        return next;
      });
      return;
    }

    const backup = collapseBackupRef.current;
    if (backup) {
      setEdges(backup.edges);
      setHidden(new Set(backup.hidden));
      collapseBackupRef.current = null;
    }
  };

  const q = filter.toLowerCase();

  const base =
    selected.size > 0 ? nodes.filter((n) => selected.has(n.id)) : nodes;
  const rows = q
    ? base.filter(
        (n) =>
          n.label?.toLowerCase().includes(q) ||
          n.type?.toLowerCase().includes(q) ||
          (n.file as string | undefined)?.toLowerCase().includes(q),
      )
    : base;

  const collectChainIds = (
    startId: string,
    direction: "ancestors" | "descendants" | "both",
  ): Set<string> => {
    const collectOne = (dir: "ancestors" | "descendants"): Set<string> => {
      const visited = new Set<string>();
      const stack = [startId];

      while (stack.length > 0) {
        const id = stack.pop()!;
        if (visited.has(id)) continue;
        visited.add(id);

        if (dir === "descendants") {
          edges
            .filter((e) => e.from === id)
            .forEach((e) => {
              if (!visited.has(e.to)) stack.push(e.to);
            });
        } else {
          edges
            .filter((e) => e.to === id)
            .forEach((e) => {
              if (!visited.has(e.from)) stack.push(e.from);
            });
        }
      }

      return visited;
    };

    if (direction === "both") {
      const up = collectOne("ancestors");
      const down = collectOne("descendants");
      return new Set([...up, ...down]);
    }

    return collectOne(direction);
  };

  const isolateNodeChain = (
    nodeId: string,
    direction: "ancestors" | "descendants" | "both",
  ) => {
    const keep = collectChainIds(nodeId, direction);
    setHidden(new Set(nodes.filter((n) => !keep.has(n.id)).map((n) => n.id)));
  };

  const isolateSelectionChain = (
    direction: "ancestors" | "descendants" | "both",
  ) => {
    const selectedNodes = nodes.filter((n) => selected.has(n.id));
    if (selectedNodes.length === 0) return;

    const keep = new Set<string>();
    selectedNodes.forEach((n) => {
      collectChainIds(n.id, direction).forEach((id) => keep.add(id));
    });

    setHidden(new Set(nodes.filter((n) => !keep.has(n.id)).map((n) => n.id)));
  };

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <Group m="xs" gap="xs" align="center" wrap="nowrap">
        <TextInput
          size="xs"
          placeholder="Filter nodes…"
          value={filter}
          onChange={(e) => setFilter(e.currentTarget.value)}
          style={{ flex: 1 }}
          rightSection={
            selected.size > 0 ? (
              <Badge size="xs" variant="light">
                {rows.length}/{selected.size}
              </Badge>
            ) : (
              <Text fz="xs" c="dimmed">
                {rows.length}/{nodes.length}
              </Text>
            )
          }
          rightSectionWidth={52}
        />
        <Checkbox
          size="xs"
          label="Colapsar métodos"
          checked={collapseMethods}
          onChange={(e) => onToggleCollapse(e.currentTarget.checked)}
        />
        <Group gap={4} wrap="nowrap">
          <Tooltip
            label="Seleccionados: mostrar solo ascendentes (recursivo)"
            withArrow
            openDelay={300}
          >
            <ActionIcon
              variant="subtle"
              size="sm"
              disabled={selected.size < 1}
              onClick={() => isolateSelectionChain("ancestors")}
            >
              <IconArrowUp size={14} />
            </ActionIcon>
          </Tooltip>
          <Tooltip
            label="Seleccionados: mostrar solo descendentes (recursivo)"
            withArrow
            openDelay={300}
          >
            <ActionIcon
              variant="subtle"
              size="sm"
              disabled={selected.size < 1}
              onClick={() => isolateSelectionChain("descendants")}
            >
              <IconArrowDown size={14} />
            </ActionIcon>
          </Tooltip>
          <Tooltip
            label="Seleccionados: mostrar ascendentes y descendentes (recursivo)"
            withArrow
            openDelay={300}
          >
            <ActionIcon
              variant="subtle"
              size="sm"
              disabled={selected.size < 1}
              onClick={() => isolateSelectionChain("both")}
            >
              <IconArrowsUpDown size={14} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>
      <ScrollArea style={{ flex: 1 }}>
        <Table
          fz="xs"
          styles={{ th: { padding: "3px 8px" }, td: { padding: "3px 8px" } }}
        >
          <Table.Thead>
            <Table.Tr>
              <Table.Th>id</Table.Th>
              <Table.Th>name</Table.Th>
              <Table.Th>type</Table.Th>
              <Table.Th>file</Table.Th>
              <Table.Th>line</Table.Th>
              <Table.Th>actions</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((n) => (
              <Table.Tr key={n.id}>
                <Table.Td>{n.id}</Table.Td>
                <Table.Td>{n.name}</Table.Td>
                <Table.Td>{n.type}</Table.Td>
                <Table.Td>{n.file}</Table.Td>
                <Table.Td>{n.line}</Table.Td>
                <Table.Td>
                  <Group gap={4} wrap="nowrap">
                    <Tooltip
                      label="Mostrar solo ascendentes (quiénes llaman a este nodo), recursivo"
                      withArrow
                      openDelay={300}
                    >
                      <ActionIcon
                        variant="subtle"
                        size="sm"
                        onClick={() => isolateNodeChain(n.id, "ancestors")}
                      >
                        <IconArrowUp size={14} />
                      </ActionIcon>
                    </Tooltip>
                    <Tooltip
                      label="Mostrar solo descendentes (a quién llama este nodo), recursivo"
                      withArrow
                      openDelay={300}
                    >
                      <ActionIcon
                        variant="subtle"
                        size="sm"
                        onClick={() => isolateNodeChain(n.id, "descendants")}
                      >
                        <IconArrowDown size={14} />
                      </ActionIcon>
                    </Tooltip>
                    <Tooltip
                      label="Mostrar ascendentes y descendentes al mismo tiempo, recursivo"
                      withArrow
                      openDelay={300}
                    >
                      <ActionIcon
                        variant="subtle"
                        size="sm"
                        onClick={() => isolateNodeChain(n.id, "both")}
                      >
                        <IconArrowsUpDown size={14} />
                      </ActionIcon>
                    </Tooltip>
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </ScrollArea>
    </div>
  );
};

export default Nodes;
