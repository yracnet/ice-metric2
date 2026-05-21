import { useMemo, useRef, useState } from "react";
import { toBlob } from "html-to-image";
import {
  ScrollArea,
  Table,
  Text,
  ActionIcon,
  Tooltip,
  Divider,
  Box,
  Collapse,
  UnstyledButton,
} from "@mantine/core";
import {
  IconSitemap,
  IconChevronDown,
  IconChevronRight,
  IconCamera,
} from "@tabler/icons-react";
import { useGraph, type GraphEdge } from "@ctx";
import { IceStatsBlock } from "./iceResultStyle";

// ── metric definitions ────────────────────────────────────────────────────────

const METRICS = [
  {
    key: "NCFG",
    ki: 1,
    label: "NCFG(R)",
    name: "Nº Configuración",
    desc: "Número de elementos de enrutamiento estructural (routers) en la cadena de configuración que habilitan la exposición o ejecución del servicio R.",
  },
  {
    key: "NFP",
    ki: 2,
    label: "NFP(R)",
    name: "Nº Funciones Puras",
    desc: "Número de funciones independientes no asociadas a clases que son invocadas directa o indirectamente para ejecutar el servicio R.",
  },
  {
    key: "NMC",
    ki: 3,
    label: "NMC(R)",
    name: "Nº Métodos de Clase",
    desc: "Número de métodos de clase invocados directa o indirectamente para ejecutar el servicio R.",
  },
  {
    key: "NFOS",
    ki: 4,
    label: "NFOS(R)",
    name: "Nº Func. Orden Superior",
    desc: "Número de funciones de orden superior invocadas directa o indirectamente para ejecutar el servicio R.",
  },
  {
    key: "SNCA",
    ki: 5,
    label: "SNCA(R)",
    name: "Σ Clases Acopladas",
    desc: "Número total de clases acopladas y estructuralmente necesarias para ejecutar el servicio R.",
  },
  {
    key: "SPE",
    ki: 3,
    label: "SPE(R)",
    name: "Σ Profundidad Estructural",
    desc: "Suma de la distancia estructural de las relaciones entre los módulos que participan en la cadena de ejecución del servicio R.",
  },
] as const;

const KI_BY_KEY = Object.fromEntries(
  METRICS.map((m) => [m.key, m.ki]),
) as Record<(typeof METRICS)[number]["key"], number>;

// ── constants ─────────────────────────────────────────────────────────────────

const HTTP_VERBS = new Set([
  "GET",
  "POST",
  "PUT",
  "DELETE",
  "PATCH",
  "HEAD",
  "OPTIONS",
]);

// ── types ─────────────────────────────────────────────────────────────────────

interface ServiceRow {
  rank: number;
  url: string;
  routeId: string;
  NFP_PUBLIC: number;
  NFP_PRIVATE: number;
  NFP: number;
  NMC_PUBLIC: number;
  NMC_PRIVATE: number;
  NFOS: number;
  NMC: number;
  CLASS_COUNT: number;
  SNCA: number;
  SPE: number;
  NCFG: number;
  ICE: number;
  subgraphIds: Set<string>;
}

// ── component ─────────────────────────────────────────────────────────────────

const IceResult = () => {
  const { nodes, edges, setHidden } = useGraph();
  const [focused, setFocused] = useState<string | null>(null);

  const rows = useMemo<ServiceRow[]>(() => {
    type N = (typeof nodes)[number];
    type E = (typeof edges)[number];

    // Helper: clean node name — use `name`, fall back to first line of `label`
    const nodeName = (n: N) => String(n.name ?? (n.label ?? "").split("\n")[0]);

    // Build adjacency indices
    const byId = new Map(nodes.map((n) => [n.id, n]));
    const out = new Map<string, E[]>();
    const inn = new Map<string, E[]>();
    for (const e of edges) {
      if (!out.has(e.from)) out.set(e.from, []);
      out.get(e.from)!.push(e);
      if (!inn.has(e.to)) inn.set(e.to, []);
      inn.get(e.to)!.push(e);
    }

    // ── Backward BFS to collect all ancestor USE-mount paths ─────────────────
    // Walks ALL incoming edges regardless of node type, so it works for router,
    // hof, function, or any other node type acting as a sub-router.
    // Returns { prefix, backIds } where prefix = /mount1/mount2/... (outermost first)
    // and backIds = every ancestor node id (used for the focus subgraph).
    const computeAncestry = (
      routeId: string,
    ): { prefix: string; backIds: Set<string> } => {
      const backIds = new Set<string>();
      // Each entry: [nodeId, depth]
      const useParts: Array<{ depth: number; path: string }> = [];
      const visited = new Set<string>();

      const walk = (id: string, depth: number) => {
        if (visited.has(id)) return;
        visited.add(id);
        backIds.add(id);
        for (const e of inn.get(id) ?? []) {
          const parent = byId.get(e.from);
          if (!parent) continue;
          // Any ancestor that is a route with "USE /xxx" contributes a segment
          if (parent.type === "route") {
            const nm = nodeName(parent);
            if (nm.startsWith("USE ")) {
              const mount = nm.slice(4);
              if (mount && mount !== "*") {
                useParts.push({ depth, path: mount });
              }
            }
          }
          walk(e.from, depth + 1);
        }
      };

      walk(routeId, 0);

      // Sort outermost first (highest depth = furthest ancestor)
      useParts.sort((a, b) => b.depth - a.depth);
      return { prefix: useParts.map((u) => u.path).join(""), backIds };
    };

    // ── Expand backbone: follow factory/call edges from ancestry-chain nodes ────
    // Pipeline steps in the backward chain may invoke HOFs/functions via
    // factory or call edges (e.g. withAuthentication on step0 of USE *).
    // Walking only backward misses those — we need to fan out from each
    // backbone node via non-middleware edges to capture them.
    const expandBackbone = (
      ids: Set<string>,
    ): { extraIds: Set<string>; extraEdges: E[] } => {
      const extraIds = new Set<string>();
      const extraEdges: E[] = [];
      const visit = (id: string) => {
        for (const e of out.get(id) ?? []) {
          if (e.type === "middleware") continue;
          if (extraIds.has(e.to) || ids.has(e.to)) continue;
          extraEdges.push(e);
          extraIds.add(e.to);
          visit(e.to);
        }
      };
      for (const id of ids) visit(id);
      return { extraIds, extraEdges };
    };

    // ── Forward DFS to collect execution subgraph ─────────────────────────────
    const forwardDfs = (
      routeId: string,
    ): { fwdIds: Set<string>; fwdEdges: GraphEdge[] } => {
      const fwdIds = new Set<string>();
      const fwdEdges: E[] = [];
      const dfs = (nid: string) => {
        if (fwdIds.has(nid)) return;
        fwdIds.add(nid);
        for (const e of out.get(nid) ?? []) {
          fwdEdges.push(e);
          dfs(e.to);
        }
      };
      dfs(routeId);
      return { fwdIds, fwdEdges };
    };

    // ── Build one row per HTTP-verb route node ────────────────────────────────
    const result: ServiceRow[] = [];

    for (const node of nodes) {
      if (node.type !== "route") continue;
      const nm = nodeName(node);
      const sp = nm.indexOf(" ");
      if (sp < 0) continue;
      const method = nm.slice(0, sp);
      if (!HTTP_VERBS.has(method)) continue;
      const path = nm.slice(sp + 1);

      const { prefix, backIds } = computeAncestry(node.id);
      const { extraIds: backExtra, extraEdges: backExtraEdges } =
        expandBackbone(backIds);
      const { fwdIds, fwdEdges } = forwardDfs(node.id);

      // Focus subgraph = full backward chain (config/routers) + HOFs/fns
      // called from backbone steps (factory/call edges) + forward chain (handlers)
      const subgraphIds = new Set([...backIds, ...backExtra, ...fwdIds]);
      const url = `${method} ${prefix}${path}`;

      // Metrics operate on forward execution subgraph + HOFs/functions invoked
      // from backbone steps (factory/call edges on the config chain, e.g. withAuthentication)
      const metricIds = new Set([...fwdIds, ...backExtra]);
      const sub = [...metricIds]
        .map((id) => byId.get(id))
        .filter((n): n is N => !!n);

      const NFP_PUBLIC = sub.filter((n) => n.type === "function").length;
      const NFP_PRIVATE = sub.filter(
        (n) => n.type === "function-private",
      ).length;
      const NFP = NFP_PUBLIC + NFP_PRIVATE;
      const NFOS = sub.filter((n) => n.type === "hof").length;
      const NMC_PUBLIC = sub.filter((n) => n.type === "method").length;
      const NMC_PRIVATE = sub.filter((n) => n.type === "method-private").length;
      const NMC = NMC_PUBLIC + NMC_PRIVATE;

      const classNodes = sub.filter((n) => n.type === "class");
      const CLASS_COUNT = classNodes.length;
      const SNCA =
        classNodes.length > 0
          ? classNodes.length
          : NMC > 0
            ? new Set(
                sub
                  .filter((n) => n.type === "method" && n.file)
                  .map((n) => n.file as string),
              ).size
            : 0;

      // SPE: deduplicate by unique (fromFile → toFile) pair — multiple calls
      // between methods of the same two modules count as a single structural
      // coupling, since SPE measures inter-module distance, not invocation count.
      const seenFilePairs = new Set<string>();
      const allMetricEdges = [...fwdEdges, ...backExtraEdges];
      const SPE = allMetricEdges.reduce<number>((s, e) => {
        const fromFile = byId.get(e.from)?.file ?? e.from;
        const toFile = byId.get(e.to)?.file ?? e.to;
        if (fromFile === toFile) return s; // same-file edges don't add inter-module weight
        const pair = `${fromFile}→${toFile}`;
        if (seenFilePairs.has(pair)) return s;
        seenFilePairs.add(pair);
        return s + (e.weight ?? 0);
      }, 0);

      const NCFG = [...backIds]
        .map((id) => byId.get(id))
        .filter((n) => n?.type === "router").length;
      const ICE =
        KI_BY_KEY.NFP * NFP +
        KI_BY_KEY.NFOS * NFOS +
        KI_BY_KEY.NMC * NMC +
        KI_BY_KEY.SNCA * SNCA +
        KI_BY_KEY.SPE * SPE +
        KI_BY_KEY.NCFG * NCFG;

      result.push({
        rank: 0,
        url,
        routeId: node.id,
        NFP_PUBLIC,
        NFP_PRIVATE,
        NFP,
        NMC_PUBLIC,
        NMC_PRIVATE,
        NFOS,
        NMC,
        CLASS_COUNT,
        SNCA,
        SPE,
        NCFG,
        ICE,
        subgraphIds,
      });
    }

    // Sort by ICE descending
    result.sort((a, b) => b.ICE - a.ICE);
    result.forEach((r, i) => {
      r.rank = i + 1;
    });
    return result;
  }, [nodes, edges]);

  // ── Refs ─────────────────────────────────────────────────────────────────

  const containerRef = useRef<HTMLDivElement>(null);

  // ── Copy as image ─────────────────────────────────────────────────────────

  const handleCopyAsImage = async () => {
    if (!containerRef.current) return;
    const urlCells =
      containerRef.current.querySelectorAll<HTMLElement>("[data-url-cell]");
    urlCells.forEach((c) => (c.style.filter = "blur(6px)"));
    try {
      const blob = await toBlob(containerRef.current, {
        cacheBust: true,
        pixelRatio: 2,
      });
      if (!blob) return;
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
    } finally {
      urlCells.forEach((c) => (c.style.filter = ""));
    }
  };

  // ── Focus handler ─────────────────────────────────────────────────────────

  const handleFocus = (row: ServiceRow) => {
    if (focused === row.routeId) {
      setFocused(null);
      setHidden(new Set());
    } else {
      setFocused(row.routeId);
      setHidden(
        new Set(
          nodes.filter((n) => !row.subgraphIds.has(n.id)).map((n) => n.id),
        ),
      );
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  const formula = `ICE(R) = ${METRICS.map((m) => `${m.ki}·${m.label.replace("(R)", "")}`).join(" + ")}`;
  const [legendOpen, setLegendOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);

  const stats = useMemo(() => {
    if (rows.length === 0) return null;
    const n = rows.length;
    const iceVals = rows.map((r) => r.ICE);
    const sorted = [...iceVals].sort((a, b) => a - b);
    const sum = iceVals.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const median =
      n % 2 === 0
        ? (sorted[n / 2 - 1] + sorted[n / 2]) / 2
        : sorted[Math.floor(n / 2)];
    const stdDev = Math.sqrt(
      iceVals.reduce((s, v) => s + (v - mean) ** 2, 0) / n,
    );
    const low = rows.filter((r) => r.ICE <= 40).length;
    const mid = rows.filter((r) => r.ICE > 40 && r.ICE <= 80).length;
    const high = rows.filter((r) => r.ICE > 80).length;
    const totalPublicFunctions = nodes.filter(
      (nd) => nd.type === "function",
    ).length;
    const totalPrivateFunctions = nodes.filter(
      (nd) => nd.type === "function-private",
    ).length;
    const totalFunctions = totalPublicFunctions + totalPrivateFunctions;
    const totalPublicMethods = nodes.filter(
      (nd) => nd.type === "method",
    ).length;
    const totalPrivateMethods = nodes.filter(
      (nd) => nd.type === "method-private",
    ).length;
    const totalMethods = totalPublicMethods + totalPrivateMethods;
    const totalClasses = nodes.filter((nd) => nd.type === "class").length;
    const totalConfigs = nodes.filter((nd) => nd.type === "router").length;

    const avgMethodsPerClass =
      totalClasses > 0 ? totalMethods / totalClasses : 0;
    const avgFunctionsPerService = totalFunctions / n;
    const avgMethodsPerService = totalMethods / n;
    const avgFunctionsAndMethodsPerService =
      (totalFunctions + totalMethods) / n;

    const metricStats = METRICS.map((m) => {
      const vals = rows.map((r) => r[m.key as keyof ServiceRow] as number);
      const ms = vals.reduce((a, b) => a + b, 0);
      return {
        key: m.key,
        label: m.label,
        max: Math.max(...vals),
        min: Math.min(...vals),
        avg: ms / n,
      };
    });
    return {
      n,
      ice: { max: sorted[n - 1], min: sorted[0], mean, median, stdDev },
      low,
      mid,
      high,
      totals: {
        totalPublicFunctions,
        totalPrivateFunctions,
        totalClasses,
        totalMethods,
        totalConfigs,
      },
      averages: {
        avgMethodsPerClass,
        avgFunctionsPerService,
        avgMethodsPerService,
        avgFunctionsAndMethodsPerService,
      },
      metricStats,
    };
  }, [rows, nodes]);

  return (
    <div
      ref={containerRef}
      style={{ height: "100%", display: "flex", flexDirection: "column" }}
    >
      {/* ── Header ── */}
      <Box
        px="xs"
        pt={6}
        pb={4}
        style={{
          borderBottom: "1px solid var(--mantine-color-default-border)",
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
        }}
      >
        <div>
          <Text fz={11} fw={600} tt="uppercase" c="dimmed" lts={0.5}>
            Índice de Complejidad Estructural
          </Text>
          <Text fz={10} c="dimmed" mt={2} ff="monospace">
            {formula}
          </Text>
        </div>
        <Tooltip
          label="Copiar tabla como imagen (URLs difuminadas)"
          withArrow
          openDelay={300}
        >
          <ActionIcon
            size="xs"
            variant="subtle"
            color="gray"
            onClick={handleCopyAsImage}
          >
            <IconCamera size={13} />
          </ActionIcon>
        </Tooltip>
      </Box>

      {/* ── Legend toggle ── */}
      <UnstyledButton
        onClick={() => setLegendOpen((o) => !o)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          padding: "3px 8px",
          borderBottom: "1px solid var(--mantine-color-default-border)",
        }}
      >
        {legendOpen ? (
          <IconChevronDown
            size={10}
            style={{ color: "var(--mantine-color-dimmed)" }}
          />
        ) : (
          <IconChevronRight
            size={10}
            style={{ color: "var(--mantine-color-dimmed)" }}
          />
        )}
        <Text fz={10} c="dimmed">
          Descripción de métricas
        </Text>
      </UnstyledButton>

      <Collapse in={legendOpen}>
        <Box
          px="xs"
          py={4}
          style={{
            borderBottom: "1px solid var(--mantine-color-default-border)",
          }}
        >
          {METRICS.map((m) => (
            <Box
              key={m.key}
              style={{ display: "flex", gap: 4, marginBottom: 2 }}
            >
              <Text fz={10} fw={600} ff="monospace" style={{ minWidth: 62 }}>
                {m.label}
              </Text>
              <Text fz={10} c="dimmed" style={{ flex: 1, lineHeight: 1.4 }}>
                <Text span fz={9} fw={500} ff="monospace" c="dimmed">
                  K={m.ki}
                </Text>{" "}
                {m.desc}
              </Text>
            </Box>
          ))}
        </Box>
      </Collapse>

      {/* ── Stats toggle ── */}
      <UnstyledButton
        onClick={() => setStatsOpen((o) => !o)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 4,
          padding: "3px 8px",
          borderBottom: "1px solid var(--mantine-color-default-border)",
        }}
      >
        {statsOpen ? (
          <IconChevronDown
            size={10}
            style={{ color: "var(--mantine-color-dimmed)" }}
          />
        ) : (
          <IconChevronRight
            size={10}
            style={{ color: "var(--mantine-color-dimmed)" }}
          />
        )}
        <Text fz={10} c="dimmed">
          Estadísticas ICE
        </Text>
      </UnstyledButton>

      <Collapse in={statsOpen}>
        {stats ? (
          <IceStatsBlock>
            <div className="ice-stats-grid">
              <section>
                <h4 className="ice-card-title">Estadisticas ICE</h4>
                <table className="ice-metrics-table">
                  <thead>
                    <tr>
                      <th>Metrica</th>
                      <th>Valor</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(
                      [
                        ["Servicios", stats.n],
                        ["Maximo", stats.ice.max],
                        ["Minimo", stats.ice.min],
                        ["Media", stats.ice.mean.toFixed(2)],
                        ["Mediana", stats.ice.median],
                        ["Desv. estandar", stats.ice.stdDev.toFixed(2)],
                        [
                          "Σ Funciones publicas",
                          stats.totals.totalPublicFunctions,
                        ],
                        [
                          "Σ Funciones privadas",
                          stats.totals.totalPrivateFunctions,
                        ],
                        ["Σ Clases", stats.totals.totalClasses],
                        ["Σ Metodos", stats.totals.totalMethods],
                        ["Σ Configuraciones", stats.totals.totalConfigs],
                        [
                          "Prom. metodos/clase",
                          stats.averages.avgMethodsPerClass.toFixed(2),
                        ],
                        [
                          "Prom. funciones/servicio",
                          stats.averages.avgFunctionsPerService.toFixed(2),
                        ],
                        [
                          "Prom. metodos/servicio",
                          stats.averages.avgMethodsPerService.toFixed(2),
                        ],
                        [
                          "Prom. funcs+metodos/servicio",
                          stats.averages.avgFunctionsAndMethodsPerService.toFixed(
                            2,
                          ),
                        ],
                      ] as [string, string | number][]
                    ).map(([label, value]) => (
                      <tr key={label}>
                        <td className="ice-metric-name">{label}</td>
                        <td className="ice-metric-value right">{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <section>
                <h4 className="ice-card-title">Metricas individuales</h4>
                <table className="ice-metrics-table">
                  <thead>
                    <tr>
                      <th></th>
                      <th>max</th>
                      <th>min</th>
                      <th>avg</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.metricStats.map((ms) => (
                      <tr key={ms.key}>
                        <td className="ice-metric-name">{ms.key}</td>
                        <td className="ice-metric-value">{ms.max}</td>
                        <td className="ice-metric-value">{ms.min}</td>
                        <td className="ice-metric-value">
                          {ms.avg.toFixed(1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <h4 className="ice-card-title">Distribucion de complejidad</h4>
                <table className="ice-distribution-table">
                  <thead>
                    <tr>
                      <th>Rango ICE</th>
                      <th>Servicios</th>
                      <th>%</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="dist-low">
                      <td>≤ 40</td>
                      <td>{stats.low}</td>
                      <td>{((stats.low * 100) / stats.n).toFixed(1)}%</td>
                    </tr>
                    <tr className="dist-mid">
                      <td>41-80</td>
                      <td>{stats.mid}</td>
                      <td>{((stats.mid * 100) / stats.n).toFixed(1)}%</td>
                    </tr>
                    <tr className="dist-high">
                      <td>&gt; 80</td>
                      <td>{stats.high}</td>
                      <td>{((stats.high * 100) / stats.n).toFixed(1)}%</td>
                    </tr>
                  </tbody>
                </table>
              </section>
            </div>
          </IceStatsBlock>
        ) : (
          <Box px="xs" py={4}>
            <Text fz={10} c="dimmed">
              Sin datos.
            </Text>
          </Box>
        )}
      </Collapse>

      <Divider />

      {/* ── Table ── */}
      <ScrollArea style={{ flex: 1 }}>
        <Table
          fz="xs"
          stickyHeader
          striped
          withColumnBorders
          styles={{
            th: {
              padding: "4px 6px",
              fontSize: 10,
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.4px",
              whiteSpace: "nowrap",
            },
            td: { padding: "3px 6px" },
          }}
        >
          <Table.Thead>
            <Table.Tr
              style={{
                fontSize: 10,
                fontFamily: "monospace",
              }}
            >
              <Table.Th>#</Table.Th>
              <Table.Th>Servicio REST</Table.Th>
              {METRICS.map((m) => (
                <Table.Th key={m.key}>
                  <Tooltip
                    label={
                      <Box style={{ maxWidth: 260 }}>
                        <Text fz={11} fw={700}>
                          {m.name}
                        </Text>
                        <Text fz={10} mt={2}>
                          {m.desc}
                        </Text>
                        <Text fz={10} mt={4} ff="monospace" c="dimmed">
                          Peso K={m.ki}
                        </Text>
                      </Box>
                    }
                    withArrow
                    multiline
                    openDelay={300}
                    w={280}
                  >
                    <span style={{ cursor: "help" }}>{m.key}</span>
                  </Tooltip>
                </Table.Th>
              ))}
              <Table.Th>
                <Tooltip label={formula} withArrow openDelay={300}>
                  <span style={{ cursor: "help" }}>ICE</span>
                </Tooltip>
              </Table.Th>
              <Table.Th style={{ width: 24 }} />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody
            style={{
              fontSize: 10,
              fontFamily: "monospace",
            }}
          >
            {rows.map((row) => (
              <Table.Tr
                key={row.routeId}
                style={
                  focused === row.routeId
                    ? {
                        outline: "2px solid var(--mantine-color-blue-5)",
                        outlineOffset: -2,
                      }
                    : undefined
                }
              >
                <Table.Td c="dimmed" fz={10} width={20}>
                  {row.rank}
                </Table.Td>
                <Table.Td
                  data-url-cell
                  style={{
                    maxWidth: 140,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                    fontSize: 10,
                    position: "relative",
                  }}
                  title={row.url}
                >
                  <b>{row.url.split(" ")[0]} </b>
                  <span>{row.url.split(" ")[1]}</span>
                </Table.Td>
                {METRICS.map((m) => (
                  <Table.Td key={m.key} ta="center" width={20}>
                    {row[m.key as keyof ServiceRow] as number}
                  </Table.Td>
                ))}
                <Table.Td
                  ta="center"
                  fw={700}
                  style={{
                    background:
                      row.ICE <= 40
                        ? "var(--mantine-color-green-light)"
                        : row.ICE <= 80
                          ? "var(--mantine-color-yellow-light)"
                          : "var(--mantine-color-red-light)",
                    color:
                      row.ICE <= 40
                        ? "var(--mantine-color-green-light-color)"
                        : row.ICE <= 80
                          ? "var(--mantine-color-yellow-light-color)"
                          : "var(--mantine-color-red-light-color)",
                  }}
                  width={20}
                >
                  {row.ICE}
                </Table.Td>
                <Table.Td>
                  <Tooltip
                    label={
                      focused === row.routeId
                        ? "Mostrar todos los nodos"
                        : "Aislar subgrafo del servicio"
                    }
                    withArrow
                    openDelay={400}
                  >
                    <ActionIcon
                      size="xs"
                      variant={focused === row.routeId ? "filled" : "subtle"}
                      color="blue"
                      onClick={() => handleFocus(row)}
                    >
                      <IconSitemap size={12} />
                    </ActionIcon>
                  </Tooltip>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
        {rows.length === 0 && (
          <Text fz="xs" c="dimmed" ta="center" mt="xl">
            No se encontraron servicios REST en el grafo.
          </Text>
        )}
      </ScrollArea>
    </div>
  );
};

export default IceResult;
