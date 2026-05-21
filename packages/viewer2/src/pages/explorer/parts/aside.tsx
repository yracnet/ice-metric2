import { Tabs } from "@mantine/core";
import Toolbar from "./aside/toolbar";
import NodeOpsToolbar from "./aside/nodeOpsToolbar";
import Navigation from "./aside/navigation";
import Nodes from "./aside/nodes";
import Edges from "./aside/edges";
import Positions from "./aside/positions";
import Hidden from "./aside/hidden";
import IceResult from "./aside/iceResult";

const panelStyle: React.CSSProperties = {
  flex: 1,
  overflow: "hidden",
  display: "flex",
  flexDirection: "column",
};

const Aside = ({
  selectedId,
  onSelect,
  onReset,
}: {
  selectedId: string | null;
  onSelect: (id: string) => void;
  onReset: () => void;
}) => {
  return (
    <Tabs
      defaultValue="nodes"
      keepMounted={false}
      style={{ height: "100%", display: "flex", flexDirection: "column" }}
    >
      <Toolbar onReset={onReset} />
      <NodeOpsToolbar />

      <Tabs.List>
        <Tabs.Tab value="nodes" fz="xs">
          Nodes
        </Tabs.Tab>
        <Tabs.Tab value="edges" fz="xs">
          Edges
        </Tabs.Tab>
        <Tabs.Tab value="positions" fz="xs">
          Positions
        </Tabs.Tab>
        <Tabs.Tab value="hidden" fz="xs">
          Hidden
        </Tabs.Tab>
        <Tabs.Tab value="nav" fz="xs">
          Navigation
        </Tabs.Tab>
        <Tabs.Tab value="results" fz="xs">
          ICE Result
        </Tabs.Tab>
      </Tabs.List>

      <Tabs.Panel value="nodes" style={panelStyle}>
        <Nodes />
      </Tabs.Panel>

      <Tabs.Panel value="edges" style={panelStyle}>
        <Edges />
      </Tabs.Panel>

      <Tabs.Panel value="positions" style={panelStyle}>
        <Positions />
      </Tabs.Panel>

      <Tabs.Panel value="hidden" style={panelStyle}>
        <Hidden />
      </Tabs.Panel>

      <Tabs.Panel value="nav" style={{ flex: 1, overflow: "hidden" }}>
        <Navigation selectedId={selectedId} onSelect={onSelect} />
      </Tabs.Panel>

      <Tabs.Panel value="results" style={panelStyle}>
        <IceResult />
      </Tabs.Panel>
    </Tabs>
  );
};

export default Aside;
