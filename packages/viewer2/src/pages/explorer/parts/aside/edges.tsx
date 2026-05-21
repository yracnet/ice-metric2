import { useState } from "react";
import { ScrollArea, Table, TextInput, Text, Badge } from "@mantine/core";
import { useGraph } from "@ctx";

const Edges = () => {
  const { edges, nodes, selected } = useGraph();
  const [filter, setFilter] = useState("");
  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const q = filter.toLowerCase();

  const base =
    selected.size > 0
      ? edges.filter((e) => selected.has(e.from) || selected.has(e.to))
      : edges;
  const rows = q
    ? base.filter(
        (e) =>
          e.type?.toLowerCase().includes(q) ||
          nodeById[e.from]?.label?.toLowerCase().includes(q) ||
          nodeById[e.to]?.label?.toLowerCase().includes(q),
      )
    : base;

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <TextInput
        size="xs"
        placeholder="Filter edges…"
        value={filter}
        onChange={(e) => setFilter(e.currentTarget.value)}
        m="xs"
        rightSection={
          selected.size > 0 ? (
            <Badge size="xs" variant="light">
              {rows.length}/{base.length}
            </Badge>
          ) : (
            <Text fz="xs" c="dimmed">
              {rows.length}/{edges.length}
            </Text>
          )
        }
        rightSectionWidth={52}
      />
      <ScrollArea style={{ flex: 1 }}>
        <Table
          fz="xs"
          styles={{ th: { padding: "3px 8px" }, td: { padding: "3px 8px" } }}
        >
          <Table.Thead>
            <Table.Tr>
              <Table.Th>id</Table.Th>
              <Table.Th>fromId</Table.Th>
              <Table.Th>toId</Table.Th>
              <Table.Th>type</Table.Th>
              <Table.Th>weight</Table.Th>
              <Table.Th>label</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((e, i) => (
              <Table.Tr key={e.id ?? i}>
                <Table.Td>{e.id}</Table.Td>
                <Table.Td title={e.from}>{e.from}</Table.Td>
                <Table.Td title={e.to}>{e.to}</Table.Td>
                <Table.Td>{e.type}</Table.Td>
                <Table.Td>
                  {(e as unknown as Record<string, unknown>).weight as number}
                </Table.Td>
                <Table.Td>{e.label}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </ScrollArea>
    </div>
  );
};

export default Edges;
