import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  fetchAnswers,
  fetchParticipants,
  generateEditLinkToken,
  updateParticipantGroupName,
} from "../shared/fetchApi";
import type { AdminOutletContext } from "../appRouter";
import { MarkdownInline } from "../shared/markdown";
import { labelForAnswerValue, surveyQuestions } from "../shared/surveySchema";
import type { Answer, Participant } from "../shared/types";

const GROUP_ALL = "__all__";
const GROUP_NONE = "__none__";

const normalizeGroup = (value?: string) => value?.trim() ?? "";

const groupFilterMatches = (
  participant: Participant,
  selectedGroup: string,
) => {
  if (selectedGroup === GROUP_ALL) return true;
  const group = normalizeGroup(participant.groupName);
  if (selectedGroup === GROUP_NONE) return !group;
  return group === selectedGroup;
};

const normalizeAnswer = (value: string) => {
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.join("; ");
    return String(parsed);
  } catch {
    return value;
  }
};

const parseAnswerValues = (value: string) => {
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map((item) => String(item));
    return [String(parsed)];
  } catch {
    return [value];
  }
};

const ResponsesPage = () => {
  const { reloadTick } = useOutletContext<AdminOutletContext>();
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<string>(GROUP_ALL);
  const [selectedParticipantId, setSelectedParticipantId] = useState("");
  const [editLink, setEditLink] = useState<string>("");
  const [editLinkMessage, setEditLinkMessage] = useState("");
  const [groupDraft, setGroupDraft] = useState("");
  const [participantNameDraft, setParticipantNameDraft] = useState("");
  const [groupMessage, setGroupMessage] = useState("");
  const [savingGroup, setSavingGroup] = useState(false);

  // Limpiar el enlace generado al cambiar de participante
  useEffect(() => {
    setEditLink("");
    setEditLinkMessage("");
  }, [selectedParticipantId]);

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

  const participantsSorted = useMemo(() => {
    return [...participants]
      .filter((participant) => groupFilterMatches(participant, selectedGroup))
      .sort((a, b) => {
        const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return bTime - aTime;
      });
  }, [participants, selectedGroup]);

  const answersByParticipant = useMemo(() => {
    const map = new Map<string, Map<string, Answer>>();
    for (const row of answers) {
      if (!map.has(row.participantId)) {
        map.set(row.participantId, new Map<string, Answer>());
      }
      map.get(row.participantId)?.set(row.questionId, row);
    }
    return map;
  }, [answers]);

  useEffect(() => {
    if (participantsSorted.length === 0) {
      setSelectedParticipantId("");
      return;
    }

    const stillExists = participantsSorted.some(
      (participant) => participant.id === selectedParticipantId,
    );

    if (!stillExists) {
      setSelectedParticipantId(participantsSorted[0].id);
    }
  }, [participantsSorted, selectedParticipantId]);

  const selectedParticipant = useMemo(() => {
    return participantsSorted.find((item) => item.id === selectedParticipantId);
  }, [participantsSorted, selectedParticipantId]);

  useEffect(() => {
    setGroupDraft(selectedParticipant?.groupName?.trim() ?? "");
    setParticipantNameDraft(selectedParticipant?.name?.trim() ?? "");
    setGroupMessage("");
  }, [
    selectedParticipant?.id,
    selectedParticipant?.groupName,
    selectedParticipant?.name,
  ]);

  const selectedRows = useMemo(() => {
    if (!selectedParticipantId) return [];
    const answers =
      answersByParticipant.get(selectedParticipantId) ?? new Map();

    return surveyQuestions.map((question) => {
      const row = answers.get(question.id);
      if (!row) {
        return {
          questionId: question.id,
          questionCode: question.code ?? question.id,
          questionText: question.text,
          questionDescription: question.description ?? "",
          answerText: "Sin respuesta",
          answerIsMarkdown: false,
        };
      }

      if (question.type === "text") {
        return {
          questionId: question.id,
          questionCode: question.code ?? question.id,
          questionText: question.text,
          questionDescription: question.description ?? "",
          answerText: normalizeAnswer(row.answer),
          answerIsMarkdown: false,
        };
      }

      const values = parseAnswerValues(row.answer);
      const labels = values.map((value) =>
        labelForAnswerValue(question.id, value),
      );

      return {
        questionId: question.id,
        questionCode: question.code ?? question.id,
        questionText: question.text,
        questionDescription: question.description ?? "",
        answerText: labels.join("; "),
        answerIsMarkdown: true,
      };
    });
  }, [answersByParticipant, selectedParticipantId]);

  const onGenerateEditLink = async () => {
    if (!selectedParticipant) return;
    try {
      const token = await generateEditLinkToken(selectedParticipant.id);
      const url = new URL("/", window.location.origin);
      url.searchParams.set("editToken", token);
      const link = url.toString();
      setEditLink(link);
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(link);
        setEditLinkMessage(`Enlace de edición copiado al portapapeles.`);
      } else {
        setEditLinkMessage("");
      }
    } catch {
      setEditLinkMessage("No se pudo generar el enlace de edición.");
      setEditLink("");
    }
  };

  const onSaveGroupName = async () => {
    if (!selectedParticipant || savingGroup) return;

    setSavingGroup(true);
    setGroupMessage("");

    try {
      const result = await updateParticipantGroupName(
        selectedParticipant.id,
        groupDraft,
        participantNameDraft,
      );

      setParticipants((previous) =>
        previous.map((item) =>
          item.id === result.participantId
            ? {
                ...item,
                groupName: result.groupName,
                name: result.participantName,
              }
            : item,
        ),
      );
      setGroupMessage("Nombre y grupo actualizados.");
    } catch {
      setGroupMessage("No se pudo actualizar el grupo.");
    } finally {
      setSavingGroup(false);
    }
  };

  return (
    <section className="section-block">
      <h2>Respuestas registradas</h2>
      <p>Total de participantes: {participantsSorted.length}</p>

      <div className="admin-group-filter">
        <label htmlFor="responses-group-filter">Grupo:</label>
        <select
          id="responses-group-filter"
          value={selectedGroup}
          onChange={(event) => {
            setSelectedGroup(event.target.value);
            setEditLinkMessage("");
          }}
        >
          {groupOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className="admin-responses-layout">
        <aside className="participant-list-panel">
          <h3>Participantes</h3>
          {participantsSorted.length === 0 ? (
            <p>Sin participantes registrados.</p>
          ) : (
            <ul className="participant-list">
              {participantsSorted.map((participant) => {
                const name = participant.name?.trim() || "Sin nombre";
                const active = participant.id === selectedParticipantId;
                return (
                  <li key={participant.id}>
                    <button
                      type="button"
                      className={active ? "active" : ""}
                      onClick={() => setSelectedParticipantId(participant.id)}
                    >
                      <strong>{name}</strong>
                      <span>
                        Equipo: {participant.deviceCode?.trim() || "-"}
                      </span>
                      <span>
                        Grupo: {normalizeGroup(participant.groupName) || "-"}
                      </span>
                      <span>
                        {participant.createdAt
                          ? new Date(participant.createdAt).toLocaleString()
                          : "-"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <div className="participant-detail-panel">
          <h3>
            {selectedParticipant
              ? `Respuestas de ${selectedParticipant.name?.trim() || "Sin nombre"}`
              : "Selecciona un participante"}
          </h3>
          {selectedParticipant ? (
            <p>
              Codigo de equipo: {selectedParticipant.deviceCode?.trim() || "-"}
            </p>
          ) : null}
          {selectedParticipant ? (
            <div className="participant-group-editor">
              <label htmlFor="participant-edit-name">Nombre:</label>
              <input
                id="participant-edit-name"
                type="text"
                value={participantNameDraft}
                placeholder="Escribe el nombre"
                onChange={(event) =>
                  setParticipantNameDraft(event.target.value)
                }
              />
              <label htmlFor="participant-group-name">Grupo:</label>
              <input
                id="participant-group-name"
                type="text"
                value={groupDraft}
                placeholder="Escribe el groupName"
                onChange={(event) => setGroupDraft(event.target.value)}
              />
              <button
                type="button"
                onClick={onSaveGroupName}
                disabled={savingGroup}
              >
                {savingGroup ? "Guardando..." : "Guardar nombre y grupo"}
              </button>
              {groupMessage ? <p>{groupMessage}</p> : null}
            </div>
          ) : null}

          {selectedParticipant ? (
            <div className="response-link-actions">
              <button type="button" onClick={onGenerateEditLink}>
                Generar URL de edición (un uso)
              </button>
              <p>
                <a
                  href={editLink || undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    pointerEvents: editLink ? undefined : "none",
                    color: editLink ? undefined : "#aaa",
                  }}
                >
                  Abrir edición en nueva pestaña
                </a>
              </p>
              {editLinkMessage ? <p>{editLinkMessage}</p> : null}
            </div>
          ) : null}

          {selectedParticipant ? (
            <div className="responses-single-column">
              {selectedRows.map((row) => (
                <article
                  key={`${selectedParticipant.id}-${row.questionId}`}
                  className="response-item"
                >
                  <p className="response-item-id">#{row.questionCode}</p>
                  <p className="response-item-question">
                    <MarkdownInline text={row.questionText} />
                  </p>
                  {row.questionDescription ? (
                    <div className="response-item-description">
                      <MarkdownInline text={row.questionDescription} />
                    </div>
                  ) : null}
                  <div className="response-item-answer">
                    <strong>Respuesta:</strong>{" "}
                    {row.answerIsMarkdown ? (
                      <MarkdownInline text={row.answerText} />
                    ) : (
                      row.answerText
                    )}
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p>No hay detalle para mostrar.</p>
          )}
        </div>
      </div>
    </section>
  );
};

export default ResponsesPage;
