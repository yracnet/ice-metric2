import { useState } from "react";
import {
  ScrollArea,
  Table,
  NumberInput,
  Group,
  ActionIcon,
  Tooltip,
  Accordion,
  Select,
  TextInput,
} from "@mantine/core";
import {
  IconDeviceFloppy,
  IconArrowBackUp,
  IconTrash,
} from "@tabler/icons-react";
import { useGraph } from "@ctx";
import { usePositionHistory } from "@ctx/hooks";
import type { PositionMap } from "@ctx";

const POSITIONS_KEY = "ice-positions-profiles";

type SavedNodePosition = {
  id: string;
  name?: string;
  type?: string;
  label?: string;
  x: number;
  y: number;
};

type PosProfileV2 = {
  version: 2;
  entries: SavedNodePosition[];
};

type LegacyPosProfile = Record<string, { x: number; y: number }>;
type PosProfile = PosProfileV2 | LegacyPosProfile;
type PosProfileMap = Record<string, PosProfile>;

const keyOf = (v?: unknown) => (v ?? "").toString().trim().toLowerCase();

const loadPosProfiles = (): PosProfileMap => {
  try {
    return JSON.parse(localStorage.getItem(POSITIONS_KEY) ?? "{}");
  } catch {
    return {};
  }
};

const Positions = () => {
  const { nodes, selected, cyRef, setPosition } = useGraph();
  const { position, setPositionWithHistory } = usePositionHistory();
  const [profileName, setProfileName] = useState("");
  const [profiles, setProfiles] = useState<PosProfileMap>(loadPosProfiles);
  const [activeProfile, setActiveProfile] = useState<string | null>(null);

  const rows =
    selected.size > 0 ? nodes.filter((n) => selected.has(n.id)) : nodes;

  const snapshot = (): Record<string, { x: number; y: number }> => {
    const cy = cyRef.current;
    const live: Record<string, { x: number; y: number }> = {};
    if (cy)
      cy.nodes().forEach((n: any) => (live[n.id()] = { ...n.position() }));
    return live;
  };

  const update = (id: string, axis: "x" | "y", val: number | string) => {
    const num = typeof val === "string" ? parseFloat(val) : val;
    if (isNaN(num)) return;
    setPosition((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] ?? snapshot()[id] ?? { x: 0, y: 0 }),
        [axis]: Math.round(num),
      },
    }));
  };

  const saveProfile = () => {
    const name = profileName.trim();
    if (!name) return;

    const merged = { ...position, ...snapshot() };
    const entries: SavedNodePosition[] = nodes
      .map((n) => {
        const p = merged[n.id];
        if (!p) return undefined;
        return {
          id: n.id,
          name: (n.name as string | undefined) ?? "",
          type: (n.type as string | undefined) ?? "",
          label: (n.label as string | undefined) ?? "",
          x: Math.round(p.x),
          y: Math.round(p.y),
        };
      })
      .filter(Boolean) as SavedNodePosition[];

    const profile: PosProfileV2 = { version: 2, entries };
    const next = { ...profiles, [name]: profile };
    localStorage.setItem(POSITIONS_KEY, JSON.stringify(next));
    setProfiles(next);
    setProfileName("");
  };

  const restoreProfile = () => {
    if (!activeProfile) return;
    const data = profiles[activeProfile];
    if (!data) return;

    // Legacy profile: id-only map
    if (!("version" in data)) {
      setPositionWithHistory(data as LegacyPosProfile);
      return;
    }

    // V2 profile: try id, then name+type, then label
    const v2 = data as PosProfileV2;
    const next: PositionMap = {};
    const used = new Set<string>();
    const unresolved: SavedNodePosition[] = [];

    const byId = new Map(nodes.map((n) => [n.id, n]));
    const byNameType = new Map<string, string[]>();
    const byLabel = new Map<string, string[]>();

    nodes.forEach((n) => {
      const nt = `${keyOf(n.name)}::${keyOf(n.type)}`;
      const lb = keyOf(n.label);
      byNameType.set(nt, [...(byNameType.get(nt) ?? []), n.id]);
      byLabel.set(lb, [...(byLabel.get(lb) ?? []), n.id]);
    });

    // 1) exact id
    v2.entries.forEach((e) => {
      const n = byId.get(e.id);
      if (!n || used.has(n.id)) {
        unresolved.push(e);
        return;
      }
      next[n.id] = { x: e.x, y: e.y };
      used.add(n.id);
    });

    // 2) name + type
    const unresolved2: SavedNodePosition[] = [];
    unresolved.forEach((e) => {
      const nt = `${keyOf(e.name)}::${keyOf(e.type)}`;
      const candidates = (byNameType.get(nt) ?? []).filter(
        (id) => !used.has(id),
      );
      const id = candidates[0];
      if (!id) {
        unresolved2.push(e);
        return;
      }
      next[id] = { x: e.x, y: e.y };
      used.add(id);
    });

    // 3) label
    unresolved2.forEach((e) => {
      const lb = keyOf(e.label);
      const candidates = (byLabel.get(lb) ?? []).filter((id) => !used.has(id));
      const id = candidates[0];
      if (!id) return;
      next[id] = { x: e.x, y: e.y };
      used.add(id);
    });

    setPositionWithHistory(next);
  };

  const deleteProfile = (name: string) => {
    const next = { ...profiles };
    delete next[name];
    localStorage.setItem(POSITIONS_KEY, JSON.stringify(next));
    setProfiles(next);
    if (activeProfile === name) setActiveProfile(null);
  };

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <ScrollArea style={{ flex: 1 }}>
        <Table
          fz="xs"
          styles={{ th: { padding: "3px 8px" }, td: { padding: "3px 8px" } }}
        >
          <Table.Thead>
            <Table.Tr>
              <Table.Th>id</Table.Th>
              <Table.Th>name</Table.Th>
              <Table.Th>x</Table.Th>
              <Table.Th>y</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {rows.map((n) => {
              const pos = position[n.id];
              const lx = pos ? Math.round(pos.x) : "";
              const ly = pos ? Math.round(pos.y) : "";
              return (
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
                  <Table.Td>{n.name as string}</Table.Td>
                  <Table.Td style={{ width: 70 }}>
                    <NumberInput
                      size="xs"
                      hideControls
                      value={lx}
                      onChange={(v) => update(n.id, "x", v)}
                      styles={{ input: { padding: "2px 4px", height: 22 } }}
                    />
                  </Table.Td>
                  <Table.Td style={{ width: 70 }}>
                    <NumberInput
                      size="xs"
                      hideControls
                      value={ly}
                      onChange={(v) => update(n.id, "y", v)}
                      styles={{ input: { padding: "2px 4px", height: 22 } }}
                    />
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </ScrollArea>
      <Accordion
        variant="contained"
        radius={0}
        styles={{
          content: { padding: "8px" },
          control: { padding: "4px 8px" },
        }}
      >
        <Accordion.Item value="storage">
          <Accordion.Control fz="xs">Saved profiles</Accordion.Control>
          <Accordion.Panel>
            <Group gap={4} mb={6}>
              <TextInput
                size="xs"
                placeholder="Profile name…"
                value={profileName}
                onChange={(e) => setProfileName(e.currentTarget.value)}
                style={{ flex: 1 }}
              />
              <Tooltip label="Save current positions" withArrow openDelay={400}>
                <ActionIcon
                  size="sm"
                  variant="light"
                  onClick={saveProfile}
                  disabled={!profileName.trim()}
                >
                  <IconDeviceFloppy size={14} />
                </ActionIcon>
              </Tooltip>
            </Group>
            <Group gap={4}>
              <Select
                size="xs"
                data={Object.keys(profiles)}
                value={activeProfile}
                onChange={setActiveProfile}
                placeholder="Select profile…"
                style={{ flex: 1 }}
                clearable
              />
              <Tooltip label="Restore positions" withArrow openDelay={400}>
                <ActionIcon
                  size="sm"
                  variant="light"
                  color="teal"
                  onClick={restoreProfile}
                  disabled={!activeProfile}
                >
                  <IconArrowBackUp size={14} />
                </ActionIcon>
              </Tooltip>
              <Tooltip label="Delete profile" withArrow openDelay={400}>
                <ActionIcon
                  size="sm"
                  variant="light"
                  color="red"
                  onClick={() => activeProfile && deleteProfile(activeProfile)}
                  disabled={!activeProfile}
                >
                  <IconTrash size={14} />
                </ActionIcon>
              </Tooltip>
            </Group>
          </Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </div>
  );
};

export default Positions;
