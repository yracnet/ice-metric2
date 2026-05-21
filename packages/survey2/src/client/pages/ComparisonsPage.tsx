import { useEffect, useMemo, useRef, useState } from "react";
import { GroupFilter } from "../components/GroupFilter";
import { useOutletContext } from "react-router-dom";
import { jStat } from "jstat";
import html2canvas from "html2canvas";
import {
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { fetchAnswers, fetchParticipants } from "../shared/fetchApi";
import type { AdminOutletContext } from "../appRouter";
import { MarkdownInline } from "../shared/markdown";
import {
  normalizeAnswerCode,
  optionsForQuestion,
  surveyQuestions,
} from "../shared/surveySchema";
import type { Answer } from "../shared/types";
import ComparisonStats from "./ComparisonStats";

const GROUP_ALL = "__all__";
const GROUP_NONE = "__none__";

const normalizeGroup = (value?: string) => value?.trim() ?? "";

type ScatterPair = {
  x: string;
  y: string;
};

type RawPoint = {
  x: number;
  y: number;
  participantId: string;
};

type BubblePoint = {
  x: number;
  y: number;
  z: number;
  count: number;
  fill: string;
};

type AxisOption = {
  value: number;
  label: string;
};

// const PAIRS: ScatterPair[] = [
//   { x: "4b909d68", y: "ab9a4cbc" },
//   { x: "7149398d", y: "ab9a4cbc" },
//   { x: "4b909d68", y: "c338a877" },
//   { x: "7149398d", y: "c338a877" },
//   { x: "7e81893e", y: "37446b08" },
//   { x: "4b909d68", y: "735a3e47" },
//   { x: "7149398d", y: "735a3e47" },
//   { x: "ab9a4cbc", y: "735a3e47" },
//   { x: "c338a877", y: "735a3e47" },
//   { x: "ab9a4cbc", y: "8ffb3056" },
//   { x: "c338a877", y: "0c23b3e1" },
//   { x: "4b909d68", y: "9ab17019" },
//   { x: "7e81893e", y: "9ab17019" },
//   { x: "4b909d68", y: "255317fc" },
//   { x: "8acdab8f", y: "51890171" },
// ];

// 2.3 2.6
// 2.4 2.6
// 2.3 2.7
// 2.4 2.7
// 2.5 3.1
// 2.6 3.2
// 2.7 3.3
// 4.1 4.3

const PAIRS: ScatterPair[] = [
  // Content
  { x: "4b909d68", y: "ab9a4cbc" }, // 2.3 vs 2.6 → Directorios raíz vs fragmentación (simple) 🟡 relación débil, apoyo menor
  { x: "7e81893e", y: "37446b08" }, // 2.5 vs 3.1 → Profundidad vs mantenibilidad ⭐ correlación negativa, más profundidad ≠ mejor mantenibilidad
  { x: "ab9a4cbc", y: "8ffb3056" }, // 2.6 vs 3.2 → Fragmentación (simple) vs tiempo (simple) ⭐ evidencia directa: más archivos → más tiempo
  // Anexo
  { x: "4b909d68", y: "ab9a4cbc" }, // 2.3 vs 2.6 → Directorios raíz vs fragmentación (simple) 🟡 relación débil, apoyo menor
  { x: "7149398d", y: "ab9a4cbc" }, // 2.4 vs 2.6 → Ancho máximo vs fragmentación (simple) ⭐ origen estructural del problema
  { x: "4b909d68", y: "c338a877" }, // 2.3 vs 2.7 → Directorios raíz vs fragmentación (complejo) 🟡 similar al anterior, bajo impacto
  { x: "7149398d", y: "c338a877" }, // 2.4 vs 2.7 → Ancho máximo vs fragmentación (complejo) 🟡 menos claro que el anterior
  { x: "7e81893e", y: "37446b08" }, // 2.5 vs 3.1 → Profundidad vs mantenibilidad ⭐ correlación negativa, más profundidad ≠ mejor mantenibilidad
  { x: "ab9a4cbc", y: "8ffb3056" }, // 2.6 vs 3.2 → Fragmentación (simple) vs tiempo (simple) ⭐ evidencia directa: más archivos → más tiempo
  { x: "c338a877", y: "0c23b3e1" }, // 2.7 vs 3.3 → Fragmentación (complejo) vs tiempo (complejo) ⭐ refuerza anterior, problemas en escenarios complejos
  { x: "8acdab8f", y: "51890171" }, // 4.1 vs 4.3 → Event loop vs bloqueo ❌ irrelevante para tesis, r=0, puede confundir
];

// const PAIRS: ScatterPair[] = [
//   // 🔥 COMPARACIONES CLAVE PARA LA TESIS (mostrar sí o sí)
//   { x: "ab9a4cbc", y: "8ffb3056" }, // 2.6 vs 3.2 → Fragmentación (simple) vs tiempo (simple) ⭐ evidencia directa: más archivos → más tiempo
//   { x: "c338a877", y: "0c23b3e1" }, // 2.7 vs 3.3 → Fragmentación (complejo) vs tiempo (complejo) ⭐ refuerza anterior, problemas en escenarios complejos
//   { x: "7e81893e", y: "37446b08" }, // 2.5 vs 3.1 → Profundidad vs mantenibilidad ⭐ correlación negativa, más profundidad ≠ mejor mantenibilidad
//   { x: "7149398d", y: "ab9a4cbc" }, // 2.4 vs 2.6 → Ancho máximo vs fragmentación (simple) ⭐ origen estructural del problema

//   // 🟡 SECUNDARIOS (pueden mencionarse, no son centrales)
//   { x: "7149398d", y: "c338a877" }, // 2.4 vs 2.7 → Ancho máximo vs fragmentación (complejo) 🟡 menos claro que el anterior
//   { x: "4b909d68", y: "ab9a4cbc" }, // 2.3 vs 2.6 → Directorios raíz vs fragmentación (simple) 🟡 relación débil, apoyo menor
//   { x: "4b909d68", y: "c338a877" }, // 2.3 vs 2.7 → Directorios raíz vs fragmentación (complejo) 🟡 similar al anterior, bajo impacto
//   // { x: "4b909d68", y: "735a3e47" }, // 2.3 vs 2.?? → no aparece en listado clave 🟡 secundario, ignorar en gráficos
//   // { x: "7149398d", y: "735a3e47" }, // 2.4 vs 2.?? → no aparece en listado clave 🟡 secundario
//   // { x: "ab9a4cbc", y: "735a3e47" }, // 2.6 vs 2.?? → no aparece en listado clave 🟡 secundario
//   // { x: "c338a877", y: "735a3e47" }, // 2.7 vs 2.?? → no aparece en listado clave 🟡 secundario
//   // { x: "4b909d68", y: "9ab17019" }, // 2.3 vs ??? → no aparece en listado clave 🟡 secundario
//   // { x: "7e81893e", y: "9ab17019" }, // 2.5 vs ??? → no aparece en listado clave 🟡 secundario
//   // { x: "4b909d68", y: "255317fc" }, // 2.3 vs ??? → no aparece en listado clave 🟡 secundario
//   // { x: "8acdab8f", y: "51890171" }, // 4.1 vs 4.3 → Event loop vs bloqueo ❌ irrelevante para tesis, r=0, puede confundir
// ];

const parseAnswer = (value: string): string[] => {
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map((item) => String(item));
    return [String(parsed)];
  } catch {
    return [value];
  }
};

const isSpecialAnswer = (normalized: string = ""): boolean => {
  // Detectar respuestas especiales que no deben incluirse en análisis de correlación
  const normalizedLower = normalized.toLowerCase().trim();
  return (
    normalizedLower.includes("no estoy seguro") ||
    normalizedLower.includes("otro") ||
    normalizedLower.includes("no aplica") ||
    normalizedLower === ""
  );
};

const toNumericAnswer = (questionId: string, rawAnswer: string) => {
  for (const value of parseAnswer(rawAnswer)) {
    const normalized = normalizeAnswerCode(questionId, value);
    const numeric = Number(normalized);
    if (Number.isFinite(numeric)) {
      return numeric;
    }
  }
  return undefined;
};

const numericAxisOptionsForQuestion = (questionId: string): AxisOption[] => {
  return optionsForQuestion(questionId)
    .map((option) => ({ value: Number(option.value), label: option.label }))
    .filter((option) => Number.isFinite(option.value))
    .sort((a, b) => a.value - b.value);
};

const labelForAxisValue = (axisOptions: AxisOption[], value: number) => {
  const match = axisOptions.find((option) => option.value === value);
  return match?.label ?? String(value);
};

const domainFromAxisOptions = (axisOptions: AxisOption[]): [number, number] => {
  const numericValues = axisOptions.map((option) => option.value);

  if (numericValues.length === 0) return [0, 6];

  const min = Math.min(...numericValues);
  const max = Math.max(...numericValues);
  return [min - 0.5, max + 0.5];
};

const calculatePValueSpearman = (rho: number, n: number): number => {
  const t = rho * Math.sqrt((n - 2) / (1 - rho * rho));
  const df = n - 2;
  const p = 2 * (1 - jStat.studentt.cdf(Math.abs(t), df));
  return p;
};

const pearson = (points: RawPoint[]) => {
  const n = points.length;
  if (n < 2) return 0;

  const sumX = points.reduce((acc, point) => acc + point.x, 0);
  const sumY = points.reduce((acc, point) => acc + point.y, 0);
  const meanX = sumX / n;
  const meanY = sumY / n;

  let numerator = 0;
  let xVariance = 0;
  let yVariance = 0;

  for (const point of points) {
    const dx = point.x - meanX;
    const dy = point.y - meanY;
    numerator += dx * dy;
    xVariance += dx * dx;
    yVariance += dy * dy;
  }

  const denominator = Math.sqrt(xVariance * yVariance);
  if (denominator === 0) return 0;
  return numerator / denominator;
};

const getRanks = (values: number[]): number[] => {
  const indexed = values.map((val, idx) => ({ val, idx }));
  indexed.sort((a, b) => a.val - b.val);

  const ranks = new Array(values.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    // Encontrar el grupo de valores iguales
    while (j < indexed.length && indexed[j].val === indexed[i].val) {
      j++;
    }
    // Asignar el rango promedio al grupo
    const avgRank = (i + 1 + j) / 2;
    for (let k = i; k < j; k++) {
      ranks[indexed[k].idx] = avgRank;
    }
    i = j;
  }
  return ranks;
};

const spearman = (points: RawPoint[]) => {
  const n = points.length;
  if (n < 2) return 0;

  const xValues = points.map((p) => p.x);
  const yValues = points.map((p) => p.y);

  const xRanks = getRanks(xValues);
  const yRanks = getRanks(yValues);

  // Calcular suma de diferencias de rangos al cuadrado
  let sumDiffSquared = 0;
  for (let i = 0; i < n; i++) {
    const diff = xRanks[i] - yRanks[i];
    sumDiffSquared += diff * diff;
  }

  // Fórmula de Spearman: ρ = 1 - (6 * Σd²) / (n * (n² - 1))
  const denominator = n * (n * n - 1);
  if (denominator === 0) return 0;
  return 1 - (6 * sumDiffSquared) / denominator;
};

const questionMap = new Map(
  surveyQuestions.map((question) => [question.id, question]),
);

const ComparisonsPage = () => {
  const { reloadTick } = useOutletContext<AdminOutletContext>();
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [participants, setParticipants] = useState<
    Array<{ id: string; groupName?: string }>
  >([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([GROUP_ALL]);
  const [copyMessage, setCopyMessage] = useState("");
  const comparisonRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    const load = async () => {
      const [participantRows, answerRows] = await Promise.all([
        fetchParticipants(),
        fetchAnswers(),
      ]);
      setParticipants(participantRows);
      setAnswers(answerRows);
    };
    void load();
  }, [reloadTick]);

  const groupOptions = useMemo(() => {
    const values = new Set<string>();
    let hasUngrouped = false;

    for (const participant of participants) {
      const group = normalizeGroup(participant.groupName);
      if (!group) {
        hasUngrouped = true;
        continue;
      }
      values.add(group);
    }

    const base = [
      { value: GROUP_ALL, label: "Todos los grupos" },
      ...Array.from(values)
        .sort((a, b) => a.localeCompare(b))
        .map((value) => ({ value, label: value })),
    ];

    if (hasUngrouped) {
      base.push({ value: GROUP_NONE, label: "Sin grupo" });
    }

    return base;
  }, [participants]);

  const allowedParticipantIds = useMemo(() => {
    if (selectedGroups.includes(GROUP_ALL)) {
      return new Set(participants.map((participant) => participant.id));
    }
    return new Set(
      participants
        .filter((participant) => {
          const group = normalizeGroup(participant.groupName);
          const includeNone = selectedGroups.includes(GROUP_NONE) && !group;
          const includeGroup = group && selectedGroups.includes(group);
          return includeNone || includeGroup;
        })
        .map((participant) => participant.id),
    );
  }, [participants, selectedGroups]);

  const filteredAnswers = useMemo(() => {
    return answers.filter((answer) =>
      allowedParticipantIds.has(answer.participantId),
    );
  }, [answers, allowedParticipantIds]);

  const valueByParticipantQuestion = useMemo(() => {
    const map = new Map<string, number>();

    for (const row of filteredAnswers) {
      const numeric = toNumericAnswer(row.questionId, row.answer);
      if (numeric === undefined) continue;

      const key = `${row.participantId}::${row.questionId}`;
      if (!map.has(key)) {
        map.set(key, numeric);
      }
    }

    return map;
  }, [filteredAnswers]);

  const participantIds = useMemo(() => {
    return Array.from(
      new Set(filteredAnswers.map((item) => item.participantId)),
    );
  }, [filteredAnswers]);

  const chartModels = useMemo(() => {
    return PAIRS.flatMap((pair) => {
      const xQuestion = questionMap.get(pair.x);
      const yQuestion = questionMap.get(pair.y);
      if (!xQuestion || !yQuestion) return [];
      const xLabel = new Map(
        xQuestion.options.map((it) => [parseInt(it.value), it.label]),
      );
      const yLabel = new Map(
        yQuestion.options.map((it) => [parseInt(it.value), it.label]),
      );

      const xAxisOptions = numericAxisOptionsForQuestion(pair.x);
      const yAxisOptions = numericAxisOptionsForQuestion(pair.y);
      if (xAxisOptions.length === 0 || yAxisOptions.length === 0) return [];

      const rawPoints: RawPoint[] = [];

      for (const participantId of participantIds) {
        const x = valueByParticipantQuestion.get(`${participantId}::${pair.x}`);
        const y = valueByParticipantQuestion.get(`${participantId}::${pair.y}`);
        if (x === undefined || y === undefined) continue;
        rawPoints.push({ x, y, participantId });
      }

      const bucket = new Map<string, number>();
      for (const point of rawPoints) {
        const key = `${point.x}::${point.y}`;
        bucket.set(key, (bucket.get(key) ?? 0) + 1);
      }

      const bubblePoints: BubblePoint[] = Array.from(bucket.entries())
        .map(([key, count]) => {
          const [xRaw, yRaw] = key.split("::");
          const x = Number(xRaw);
          const y = Number(yRaw);
          return { x, y, z: count, count, fill: "#2f5597" };
        })
        .map((it) => {
          const isSpecial =
            isSpecialAnswer(xLabel.get(it.x)) ||
            isSpecialAnswer(yLabel.get(it.y));
          return {
            ...it,
            fill: isSpecial ? "#a1a1a1" : "#2f5597",
          };
        });

      const maxCount = bubblePoints.reduce(
        (acc, point) => Math.max(acc, point.count),
        1,
      );

      const rawValidPoints = rawPoints.filter((it) => {
        const isSpecial =
          isSpecialAnswer(xLabel.get(it.x)) ||
          isSpecialAnswer(yLabel.get(it.y));
        return !isSpecial;
      });

      const rPearson = pearson(rawValidPoints);
      const rhoSpearman = spearman(rawValidPoints);
      return [
        {
          pair,
          xQuestion,
          yQuestion,
          rawPoints,
          bubblePoints,
          maxCount,
          correlation1: rPearson,
          correlation1PValor: 0,
          correlation2: rhoSpearman,
          correlation2PValor: calculatePValueSpearman(
            rhoSpearman,
            rawValidPoints.length,
          ),
          xAxisOptions,
          yAxisOptions,
          xTicks: xAxisOptions.map((item) => item.value),
          yTicks: yAxisOptions.map((item) => item.value),
          xDomain: domainFromAxisOptions(xAxisOptions),
          yDomain: domainFromAxisOptions(yAxisOptions),
          totalAnswer: rawPoints.length,
          totalValid: rawValidPoints.length,
        },
      ];
    });
  }, [participantIds, valueByParticipantQuestion]);

  const copyElementAsImage = async (element: HTMLElement, filename: string) => {
    const canvas = await html2canvas(element, {
      backgroundColor: "#ffffff",
      scale: 1,
      ignoreElements: (el) =>
        el instanceof HTMLElement && el.classList.contains("no-capture"),
    });

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    );

    if (!blob) {
      throw new Error("No se pudo generar la imagen");
    }

    if (
      navigator.clipboard &&
      window.ClipboardItem &&
      navigator.clipboard.write
    ) {
      await navigator.clipboard.write([
        new ClipboardItem({ "image/png": blob }),
      ]);
      setCopyMessage("Comparaciones copiadas al portapapeles como PNG.");
      return;
    }

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}.png`;
    link.click();
    URL.revokeObjectURL(link.href);
    setCopyMessage(
      `Portapapeles no disponible. Se descargó ${filename}.png en su lugar.`,
    );
  };

  const onCopyComparison = async (
    comparisonKey: string,
    xCode: string,
    yCode: string,
  ) => {
    const element = comparisonRefs.current[comparisonKey];
    if (!element) {
      setCopyMessage("No se encontró la comparación para copiar.");
      return;
    }

    try {
      await copyElementAsImage(element, `comparacion-${xCode}-vs-${yCode}`);
    } catch {
      setCopyMessage("No se pudo copiar la imagen. Intenta nuevamente.");
    }
  };

  return (
    <section className="section-block">
      <h2>Comparaciones y diagramas de dispersion</h2>
      <div className="results-toolbar">
        {copyMessage ? <p>{copyMessage}</p> : null}
      </div>

      <div className="comparison-capture-frame">
        <p className="comparison-intro">
          Visualiza relaciones entre variables (eje X vs eje Y) para detectar
          agrupaciones, tendencias y asociaciones potenciales.
        </p>
        <div className="admin-group-filter">
          <GroupFilter
            groupOptions={groupOptions}
            selectedGroups={selectedGroups}
            setSelectedGroups={setSelectedGroups}
          />
        </div>
        <ul>
          {chartModels.map((model) => {
            return (
              <li>
                {model.xQuestion?.code} vs {model.yQuestion?.code} (
                {model.xQuestion?.id} vs {model.yQuestion?.id})
              </li>
            );
          })}
        </ul>

        <div className="comparison-grid">
          {chartModels.map((model) => {
            const comparisonKey = `${model.pair.x}-${model.pair.y}`;
            const xCode = model.xQuestion?.code ?? model.pair.x;
            const yCode = model.yQuestion?.code ?? model.pair.y;
            const xQuestionText = model.xQuestion?.text ?? model.pair.x;
            const yQuestionText = model.yQuestion?.text ?? model.pair.y;
            const xDescription = model.xQuestion?.description?.trim() ?? "";
            const yDescription = model.yQuestion?.description?.trim() ?? "";

            return (
              <article
                key={comparisonKey}
                className="comparison-card"
                ref={(el) => {
                  comparisonRefs.current[comparisonKey] = el;
                }}
              >
                <h3>
                  {xCode} vs {yCode}
                </h3>

                <div className="result-copy-actions no-capture">
                  <button
                    type="button"
                    onClick={() =>
                      onCopyComparison(comparisonKey, xCode, yCode)
                    }
                  >
                    Copiar comparación en PNG
                  </button>
                </div>

                <div className="comparison-axis-caption comparison-axis-caption--y">
                  <p className="comparison-axis-caption-title">
                    <strong>Eje Y ({yCode}):</strong>{" "}
                    <MarkdownInline text={yQuestionText} />
                  </p>
                  {yDescription ? (
                    <p className="comparison-axis-caption-description">
                      <MarkdownInline text={yDescription} />
                    </p>
                  ) : null}
                </div>

                {model.rawPoints.length === 0 ? (
                  <p className="comparison-empty">
                    No hay datos suficientes para esta combinacion.
                  </p>
                ) : (
                  <div className="comparison-chart-wrap">
                    <div className="comparison-chart-canvas">
                      <ResponsiveContainer width="100%" height={360}>
                        <ScatterChart
                          margin={{
                            top: 0,
                            right: 0,
                            bottom: 0,
                            left: 0,
                          }}
                        >
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis
                            type="number"
                            dataKey="x"
                            domain={model.xDomain}
                            ticks={model.xTicks}
                            allowDecimals={false}
                            interval={0}
                            tickFormatter={(value) =>
                              labelForAxisValue(
                                model.xAxisOptions,
                                Number(value),
                              )
                            }
                            angle={-18}
                            textAnchor="end"
                            height={90}
                          />
                          <YAxis
                            type="number"
                            dataKey="y"
                            domain={model.yDomain}
                            ticks={model.yTicks}
                            allowDecimals={false}
                            interval={0}
                            tickFormatter={(value) =>
                              labelForAxisValue(
                                model.yAxisOptions,
                                Number(value),
                              )
                            }
                            width={210}
                          />
                          <ZAxis
                            type="number"
                            dataKey="z"
                            domain={[1, Math.max(1, model.maxCount)]}
                            range={[120, 1400]}
                          />
                          <Tooltip
                            cursor={{ strokeDasharray: "3 3" }}
                            formatter={(value, name) => {
                              const numeric = Number(value);
                              if (name === "x") {
                                return [
                                  `${numeric} - ${labelForAxisValue(model.xAxisOptions, numeric)}`,
                                  "X",
                                ];
                              }
                              if (name === "y") {
                                return [
                                  `${numeric} - ${labelForAxisValue(model.yAxisOptions, numeric)}`,
                                  "Y",
                                ];
                              }
                              if (name === "z") {
                                return [numeric, "Cantidad"];
                              }
                              return [numeric, String(name)];
                            }}
                            labelFormatter={(_, payload) => {
                              const point = payload?.[0]?.payload as
                                | BubblePoint
                                | undefined;
                              if (!point) return "";
                              return `Coordenada: (${point.x}, ${point.y}) | Cantidad: ${point.count}`;
                            }}
                          />
                          <Scatter data={model.bubblePoints}>
                            <LabelList
                              dataKey="count"
                              position="center"
                              fill="#ffffff"
                              fontSize={11}
                              fontWeight={700}
                            />
                          </Scatter>
                        </ScatterChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}

                <div className="comparison-axis-caption comparison-axis-caption--x">
                  <p className="comparison-axis-caption-title">
                    <strong>Eje X ({xCode}):</strong>{" "}
                    <MarkdownInline text={xQuestionText} />
                  </p>
                  {xDescription ? (
                    <p className="comparison-axis-caption-description">
                      <MarkdownInline text={xDescription} />
                    </p>
                  ) : null}
                </div>
                <div className="comparison-axis-scales">
                  <p className="comparison-meta">
                    <strong>Respuestas: </strong> {model.rawPoints.length}
                    <span> | </span>
                    <strong>Celdas (X,Y): </strong> {model.bubblePoints.length}
                    <span> | </span>
                    <span className="red">
                      <strong>Muestras válidas: </strong>
                      {model.totalValid}/{model.totalAnswer}
                    </span>
                    <span> | </span>
                    <span className="red">
                      <strong>ρ (Spearman): </strong>
                      {model.correlation2.toFixed(3)}
                    </span>
                    <span> | </span>
                    <span className="red">
                      <strong>p-valor: </strong>
                      {model.correlation2PValor.toFixed(3)}
                    </span>
                  </p>
                  <p className="comparison-meta">
                    <strong>Tamaño:</strong> burbuja = cantidad de respuestas en
                    la misma coordenada (X,Y).
                  </p>
                  <p>
                    <strong>Escala X:</strong>{" "}
                    {model.xAxisOptions
                      .map((item) => `${item.value}=${item.label}`)
                      .join(" | ")}
                  </p>
                  <p>
                    <strong>Escala Y:</strong>{" "}
                    {model.yAxisOptions
                      .map((item) => `${item.value}=${item.label}`)
                      .join(" | ")}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ComparisonsPage;
