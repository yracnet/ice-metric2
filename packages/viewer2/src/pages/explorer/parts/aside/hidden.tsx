import { ScrollArea, Table, Checkbox, Badge, TextInput } from "@mantine/core";
import { useState } from "react";
import { useGraph } from "@ctx";
import { useToggleHidden } from "@ctx/hooks";

const Hidden = () => {
  const { nodes, hidden, selected } = useGraph();
  const toggleHidden = useToggleHidden();
  const [search, setSearch] = useState("");

  const base =
    selected.size > 0 ? nodes.filter((n) => selected.has(n.id)) : nodes;

  const q = search.trim().toLowerCase();
  const rows = q
    ? base.filter(
        (n) =>
          n.id.toLowerCase().includes(q) ||
          (n.name ?? "").toLowerCase().includes(q) ||
          (n.type ?? "").toLowerCase().includes(q),
      )
    : base;

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <TextInput
        placeholder="buscar por id, nombre o tipo…"
        size="xs"
        m="xs"
        value={search}
        onChange={(e) => setSearch(e.currentTarget.value)}
      />
      {selected.size > 0 && (
        <Badge size="xs" mx="xs" mb="xs" variant="light">
          {selected.size} selected
        </Badge>
      )}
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
              <Table.Th style={{ width: 48 }}>visible</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((n) => (
              <Table.Tr key={n.id}>
                <Table.Td
                  style={{
                    maxWidth: 80,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                  title={n.id}
                >
                  {n.id}
                </Table.Td>
                <Table.Td>{n.name}</Table.Td>
                <Table.Td>{n.type}</Table.Td>
                <Table.Td>
                  <Checkbox
                    size="xs"
                    checked={!hidden.has(n.id)}
                    onChange={() => toggleHidden(n.id)}
                  />
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </ScrollArea>
    </div>
  );
};

export default Hidden;
