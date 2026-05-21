import { useEffect, useMemo, useRef, useState } from "react";
import { GroupFilter } from "../components/GroupFilter";
import { useOutletContext } from "react-router-dom";
import html2canvas from "html2canvas";
import { Cell, Pie, PieChart } from "recharts";
import { fetchAnswers, fetchParticipants } from "../shared/fetchApi";
import type { AdminOutletContext } from "../appRouter";
import { MarkdownInline } from "../shared/markdown";
import {
  normalizeAnswerCode,
  optionsForQuestion,
  surveyQuestions,
} from "../shared/surveySchema";
import type { Answer } from "../shared/types";

const GROUP_ALL = "__all__";
const GROUP_NONE = "__none__";

const normalizeGroup = (value?: string) => value?.trim() ?? "";

const parseAnswer = (value: string): string[] => {
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map((item) => String(item));
    return [String(parsed)];
  } catch {
    return [value];
  }
};

const CHART_COLORS = [
  "#4F81BD",
  "#F79646",
  "#A5A5A5",
  "#FFC000",
  "#5B9BD5",
  "#70AD47",
  "#2F5597",
  "#8064A2",
];

type CopyMode = "pie" | "pie_legend" | "all";

const ResultsPage = () => {
  const { reloadTick } = useOutletContext<AdminOutletContext>();
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [participants, setParticipants] = useState<
    Array<{ id: string; groupName?: string }>
  >([]);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([GROUP_ALL]);
  const [copyMessage, setCopyMessage] = useState("");
  const questionRefs = useRef<Record<string, HTMLElement | null>>({});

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

  const byQuestion = useMemo(() => {
    const map = new Map<string, Answer[]>();
    for (const item of filteredAnswers) {
      if (!map.has(item.questionId)) map.set(item.questionId, []);
      map.get(item.questionId)?.push(item);
    }
    return map;
  }, [filteredAnswers]);

  const summaries = useMemo(() => {
    return surveyQuestions.map((question) => {
      const questionResponses = byQuestion.get(question.id) ?? [];

      if (question.type === "text") {
        return {
          question,
          total: questionResponses.length,
          rows: [] as Array<{
            label: string;
            count: number;
            pct: number;
            color: string;
          }>,
          textAnswers: questionResponses.map((item) => item.answer),
        };
      }

      const options = optionsForQuestion(question.id);
      const counts = new Map(options.map((o) => [o.value, 0]));

      for (const row of questionResponses) {
        for (const value of parseAnswer(row.answer)) {
          const normalized = normalizeAnswerCode(question.id, value);
          if (counts.has(normalized)) {
            counts.set(normalized, (counts.get(normalized) ?? 0) + 1);
          }
        }
      }

      const total =
        question.type === "multiple_choice"
          ? Array.from(counts.values()).reduce((acc, n) => acc + n, 0)
          : questionResponses.length;

      const rows = options.map((option, index) => {
        const count = counts.get(option.value) ?? 0;
        const pct = total > 0 ? (count / total) * 100 : 0;
        return {
          label: option.label,
          count,
          pct,
          color: CHART_COLORS[index % CHART_COLORS.length],
        };
      });

      return {
        question,
        total,
        rows,
        textAnswers: [] as string[],
      };
    });
  }, [byQuestion]);

  const reportText = useMemo(() => {
    const lines: string[] = ["Resultados agregados de encuesta", ""];

    for (const summary of summaries) {
      const questionCode = summary.question.code ?? summary.question.id;
      lines.push(`${questionCode} - ${summary.question.text}`);

      if (summary.question.type === "text") {
        if (summary.textAnswers.length === 0) {
          lines.push("  - Sin respuestas");
        } else {
          summary.textAnswers.forEach((answer, idx) => {
            lines.push(`  ${idx + 1}. ${answer}`);
          });
        }
        lines.push("");
        continue;
      }

      summary.rows.forEach((row) => {
        lines.push(`  - ${row.label}: ${row.count} (${row.pct.toFixed(1)}%)`);
      });
      lines.push("");
    }

    return lines.join("\n");
  }, [summaries]);

  const onCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      setCopyMessage("Resultados copiados al portapapeles.");
    } catch {
      setCopyMessage("No se pudo copiar automáticamente. Intenta de nuevo.");
    }
  };

  const onCopyOpenQuestionAnswers = async (
    questionId: string,
    questionCode: string,
  ) => {
    const article = questionRefs.current[questionId];
    if (!article) {
      setCopyMessage("No se encontró el bloque para copiar.");
      return;
    }

    const openAnswersFrame = article.querySelector<HTMLElement>(
      ".result-open-copy-frame",
    );

    if (!openAnswersFrame) {
      setCopyMessage("No se encontró el bloque de respuestas abiertas.");
      return;
    }

    try {
      await copyElementAsImage(openAnswersFrame, `${questionId}-abiertas`);
      setCopyMessage(
        `Respuestas abiertas de ${questionCode} copiadas como imagen.`,
      );
    } catch {
      setCopyMessage("No se pudo copiar la imagen. Intenta nuevamente.");
    }
  };

  const copyElementAsImage = async (element: HTMLElement, filename: string) => {
    const canvas = await html2canvas(element, {
      backgroundColor: "#ffffff",
      scale: 1,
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
      setCopyMessage(`Imagen copiada al portapapeles (${filename}).`);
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

  const onCopyQuestionImage = async (questionId: string, mode: CopyMode) => {
    const article = questionRefs.current[questionId];
    if (!article) {
      setCopyMessage("No se encontró el bloque para copiar.");
      return;
    }

    const frame = article.querySelector<HTMLElement>(".result-copy-frame");
    const pie = article.querySelector<HTMLElement>(".result-pie");
    const visual = article.querySelector<HTMLElement>(".result-visual");

    try {
      if (mode === "pie") {
        if (!pie) {
          setCopyMessage("No hay gráfico disponible para esta pregunta.");
          return;
        }
        await copyElementAsImage(pie, `${questionId}-torta`);
        return;
      }

      if (mode === "pie_legend") {
        if (!visual) {
          setCopyMessage("No hay gráfico con leyenda para esta pregunta.");
          return;
        }
        await copyElementAsImage(visual, `${questionId}-torta-leyenda`);
        return;
      }

      if (mode === "all") {
        if (!frame) {
          setCopyMessage("No se encontró el bloque completo para copiar.");
          return;
        }
        await copyElementAsImage(frame, `${questionId}-completo`);
        return;
      }
    } catch {
      setCopyMessage("No se pudo copiar la imagen. Intenta nuevamente.");
    }
  };

  return (
    <section className="section-block">
      <h2>Resultados agregados</h2>

      <div className="results-toolbar">
        <GroupFilter
          groupOptions={groupOptions}
          selectedGroups={selectedGroups}
          setSelectedGroups={setSelectedGroups}
        />
        <button type="button" onClick={onCopyReport}>
          Copiar resultados para informe
        </button>
        {copyMessage ? <p>{copyMessage}</p> : null}
      </div>

      {summaries.map((summary) => {
        const { question } = summary;
        const questionCode = question.code ?? question.id;

        if (question.type === "text") {
          return (
            <article
              key={question.id}
              className="result-block"
              ref={(el) => {
                questionRefs.current[question.id] = el;
              }}
            >
              <div className="result-open-copy-frame">
                <div className="result-copy-frame">
                  <div className="result-row-title">
                    <div className="result-question-id">{question.code}</div>
                    <h3 className="result-question-title">
                      <MarkdownInline text={question.text} />
                    </h3>
                  </div>
                  <p className="result-question-description">
                    <MarkdownInline text={question.description ?? ""} />
                  </p>
                </div>
                {summary.textAnswers.length === 0 ? (
                  <p>Sin respuestas.</p>
                ) : (
                  <ul>
                    {summary.textAnswers.map((item, idx) => (
                      <li key={`${question.id}-text-${idx}`}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="result-copy-actions">
                <button
                  type="button"
                  onClick={() =>
                    onCopyOpenQuestionAnswers(question.id, questionCode)
                  }
                >
                  Copiar respuestas abiertas
                </button>
              </div>
            </article>
          );
        }

        const pieData =
          summary.total === 0
            ? [{ value: 1, color: "#f1f1f1" }]
            : summary.rows.map((row) => ({
                value: row.count,
                color: row.color,
              }));

        return (
          <article
            key={question.id}
            className="result-block"
            ref={(el) => {
              questionRefs.current[question.id] = el;
            }}
          >
            <div className="result-copy-frame">
              <div className="result-row-title">
                <div className="result-question-id">{question.code}</div>
                <h3 className="result-question-title">
                  <MarkdownInline text={question.text} />
                </h3>
              </div>
              <p className="result-question-description">
                <MarkdownInline text={question.description ?? ""} />
              </p>
              <div className="result-visual">
                <div
                  className="result-pie"
                  role="img"
                  aria-label={`Distribucion de resultados de ${questionCode}`}
                >
                  <span className="result-pie-center">{questionCode}</span>
                  <PieChart width={160} height={160}>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      cx="50%"
                      cy="50%"
                      outerRadius={78}
                      innerRadius={0}
                      isAnimationActive={false}
                      stroke="none"
                    >
                      {pieData.map((item, idx) => (
                        <Cell
                          key={`${question.id}-slice-${idx}`}
                          fill={item.color}
                          stroke="none"
                        />
                      ))}
                    </Pie>
                  </PieChart>
                </div>
                <table className="result-legend">
                  <thead>
                    <tr>
                      <th className="swatch-col"></th>
                      <th className="auto">Opción</th>
                      <th className="num-col">Conteo</th>
                      <th className="num-col">%</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.rows.map((row, idx) => (
                      <tr key={`${question.id}-legend-${idx}`}>
                        <td>
                          <span
                            className="result-legend-swatch"
                            style={{ background: row.color }}
                          />
                        </td>
                        <td>
                          <MarkdownInline text={row.label} />
                        </td>
                        <td className="num-col">{row.count}</td>
                        <td className="num-col">{row.pct.toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="result-copy-actions">
              <button
                type="button"
                onClick={() => onCopyQuestionImage(question.id, "pie")}
              >
                Copiar torta
              </button>
              <button
                type="button"
                onClick={() => onCopyQuestionImage(question.id, "pie_legend")}
              >
                Copiar torta + leyenda
              </button>
              <button
                type="button"
                onClick={() => onCopyQuestionImage(question.id, "all")}
              >
                Copiar pregunta, descripcion + torta + leyenda
              </button>
            </div>
          </article>
        );
      })}
    </section>
  );
};

export default ResultsPage;
