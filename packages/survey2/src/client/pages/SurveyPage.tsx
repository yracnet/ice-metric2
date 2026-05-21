import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  fetchEditSession,
  saveSurveySubmission,
  submitSurveyEdit,
} from "../shared/fetchApi";
import { MarkdownBlock, MarkdownInline } from "../shared/markdown";
import {
  optionsForQuestion,
  surveySections,
  surveyQuestions,
  surveySchema,
} from "../shared/surveySchema";

const DRAFT_KEY = "survey:draft:v1";
const DEVICE_CODE_KEY = "survey:device-code:v1";
type MessageType = "success" | "warning" | "error";

const generateDeviceCode = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    const id = crypto.randomUUID().split("-")[0]?.toUpperCase() ?? "00000000";
    return `EQ-${id}`;
  }

  const fallback = Math.random().toString(36).slice(2, 10).toUpperCase();
  return `EQ-${fallback}`;
};

const getOrCreateDeviceCode = () => {
  try {
    const existing = localStorage.getItem(DEVICE_CODE_KEY)?.trim() ?? "";
    if (existing.length > 0) return existing;

    const created = generateDeviceCode();
    localStorage.setItem(DEVICE_CODE_KEY, created);
    return created;
  } catch {
    return generateDeviceCode();
  }
};

const createInitialAnswerState = () =>
  surveyQuestions.reduce<Record<string, string | string[]>>((acc, question) => {
    acc[question.id] = question.type === "multiple_choice" ? [] : "";
    return acc;
  }, {});

const normalizeDraftAnswers = (value: unknown) => {
  const base = createInitialAnswerState();
  if (!value || typeof value !== "object") return base;

  for (const question of surveyQuestions) {
    const raw = (value as Record<string, unknown>)[question.id];
    if (question.type === "multiple_choice") {
      base[question.id] = Array.isArray(raw)
        ? raw.map((item) => String(item))
        : [];
    } else {
      base[question.id] = typeof raw === "string" ? raw : "";
    }
  }

  return base;
};

const SurveyPage = () => {
  const [deviceCode] = useState(() => getOrCreateDeviceCode());
  const [isEditMode] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return (params.get("editToken")?.trim() ?? "").length > 0;
    } catch {
      return false;
    }
  });
  const [editToken] = useState(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      return params.get("editToken")?.trim() ?? "";
    } catch {
      return "";
    }
  });
  const [isLoadingEditSession, setIsLoadingEditSession] = useState(false);
  const [editParticipantId, setEditParticipantId] = useState("");
  const [participantName, setParticipantName] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return "";
      const parsed = JSON.parse(raw) as { participantName?: string };
      return typeof parsed.participantName === "string"
        ? parsed.participantName
        : "";
    } catch {
      return "";
    }
  });
  const [answers, setAnswers] = useState(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return createInitialAnswerState();
      const parsed = JSON.parse(raw) as { answers?: unknown };
      return normalizeDraftAnswers(parsed.answers);
    } catch {
      return createInitialAnswerState();
    }
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<MessageType>("warning");

  useEffect(() => {
    if (!editToken) return;

    const loadEditSession = async () => {
      setIsLoadingEditSession(true);
      try {
        const session = await fetchEditSession(editToken);
        setEditParticipantId(session.participantId);
        setParticipantName(session.participantName ?? "");
        setAnswers(normalizeDraftAnswers(session.answers));
        setMessageType("warning");
        setMessage(
          `Modo edición activo para ${session.participantName || "Sin nombre"}. Este enlace es de uso único al guardar.`,
        );
        // Eliminar el token de la URL tras cargar la sesión de edición
        try {
          const url = new URL(window.location.href);
          url.searchParams.delete("editToken");
          window.history.replaceState({}, "", url.toString());
        } catch {
          // no-op
        }
      } catch {
        setMessageType("error");
        setMessage(
          "No se pudo abrir el enlace de edición. Puede estar vencido o ya fue usado.",
        );
      } finally {
        setIsLoadingEditSession(false);
      }
    };

    void loadEditSession();
  }, [editToken]);

  const setSingleAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const toggleMultiAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => {
      const current = Array.isArray(prev[questionId]) ? prev[questionId] : [];
      const exists = current.includes(value);
      return {
        ...prev,
        [questionId]: exists
          ? current.filter((item) => item !== value)
          : [...current, value],
      };
    });
  };

  const onClearForm = () => {
    const confirmed = window.confirm(
      "Se borrarán todas las respuestas del formulario. ¿Deseas continuar?",
    );
    if (!confirmed) return;

    setParticipantName("");
    setAnswers(createInitialAnswerState());
    localStorage.removeItem(DRAFT_KEY);
    setMessageType("warning");
    setMessage("Formulario limpiado.");
  };

  const onOpenPrintMd = () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("view", "print-md");
      window.open(url.toString(), "_blank", "noopener,noreferrer");
    } catch {
      // no-op when URL APIs are unavailable
    }
  };

  const isQuestionAnswered = (
    value: string | string[] | undefined,
    type: "single_choice" | "multiple_choice" | "text",
  ) => {
    if (type === "multiple_choice") {
      return Array.isArray(value) && value.length > 0;
    }

    return String(value ?? "").trim().length > 0;
  };

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const unanswered = surveyQuestions.filter(
      (question) => !isQuestionAnswered(answers[question.id], question.type),
    );

    if (unanswered.length > 0) {
      setMessageType("warning");
      setMessage(
        `Faltan ${unanswered.length} preguntas por responder. Completa toda la encuesta antes de guardar.`,
      );
      return;
    }

    setIsSubmitting(true);
    setMessage("");

    try {
      if (isEditMode) {
        if (!editToken || !editParticipantId) {
          throw new Error("Edit session is missing token or participant id");
        }

        const updated = await submitSurveyEdit(
          editParticipantId,
          editToken,
          participantName,
          answers,
          deviceCode,
        );
        localStorage.removeItem(DRAFT_KEY);
        try {
          const url = new URL(window.location.href);
          url.searchParams.delete("editToken");
          window.history.replaceState({}, "", url.toString());
        } catch {
          // no-op when URL rewriting is unavailable
        }
        setAnswers(createInitialAnswerState());
        setParticipantName("");
        setMessageType("success");
        setMessage(
          `Respuestas actualizadas correctamente para ${updated.participantName}.`,
        );
      } else {
        const created = await saveSurveySubmission(
          participantName,
          answers,
          deviceCode,
        );
        setAnswers(createInitialAnswerState());
        setParticipantName("");
        localStorage.removeItem(DRAFT_KEY);
        setMessageType("success");
        setMessage(
          `Encuesta registrada correctamente para ${created.participantName}.`,
        );
      }
    } catch {
      setMessageType("error");
      setMessage(
        "No se pudo guardar la encuesta. Verifica que el servidor API esté activo.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        participantName,
        answers,
      }),
    );
  }, [answers, participantName]);

  useEffect(() => {
    if (!message) return;
    document.body.classList.add("screen-blocked");

    return () => {
      document.body.classList.remove("screen-blocked");
    };
  }, [message]);

  return (
    <form onSubmit={onSubmit}>
      <div className="print-header">
        <h1>
          <MarkdownInline text={surveySchema.meta.title} />
        </h1>
        <p>
          <MarkdownInline text={surveySchema.meta.description} />
        </p>
      </div>

      <section className="form-top-actions">
        <button
          type="button"
          onClick={onClearForm}
          disabled={isSubmitting || isLoadingEditSession}
        >
          Limpiar formulario
        </button>
        <button type="button" onClick={onOpenPrintMd}>
          Vista impresión MD
        </button>
      </section>

      <section className="participant-row">
        <label htmlFor="participant-name">Nombre (opcional)</label>
        <input
          id="participant-name"
          type="text"
          value={participantName}
          onChange={(e) => setParticipantName(e.target.value)}
          placeholder="Nombre del participante"
        />
      </section>

      {surveySections.map((section) => {
        if (section.type === "note") {
          return (
            <section
              key={section.id}
              className={`note-block note-block--${section.level ?? "info"}`}
            >
              {section.name && (
                <h2>
                  <MarkdownBlock lines={[section.name]} />
                </h2>
              )}
              <MarkdownBlock lines={section.lines ?? []} />
            </section>
          );
        }

        const questions = section.questions;

        return (
          <section key={section.id} className="section-block">
            <h2>
              {section.code ?? section.id}. {section.name}
            </h2>

            {questions.map((question) => {
              const options = optionsForQuestion(question.id);
              const currentValue = answers[question.id];
              const answered = isQuestionAnswered(currentValue, question.type);
              const questionCode = question.code ?? question.id;

              return (
                <article
                  key={question.id}
                  className={`question-block ${answered ? "answered" : "pending"}`}
                >
                  <div className="q-code">{questionCode}</div>
                  <div>
                    <h3>
                      <MarkdownInline text={question.text} />
                    </h3>
                    {question.description ? (
                      <div className="q-description">
                        <MarkdownBlock lines={[question.description]} />
                      </div>
                    ) : null}

                    {question.type === "text" ? (
                      <textarea
                        value={String(currentValue ?? "")}
                        onChange={(e) =>
                          setSingleAnswer(question.id, e.target.value)
                        }
                        rows={4}
                      />
                    ) : (
                      <div className="option-grid">
                        {options.map((option) => {
                          const inputId = `${question.id}-${option.value}`;
                          const checked = Array.isArray(currentValue)
                            ? currentValue.includes(option.value)
                            : String(currentValue) === option.value;

                          return (
                            <label
                              key={inputId}
                              htmlFor={inputId}
                              className="option-item"
                            >
                              <input
                                id={inputId}
                                type={
                                  question.type === "multiple_choice"
                                    ? "checkbox"
                                    : "radio"
                                }
                                name={question.id}
                                value={option.value}
                                checked={checked}
                                onChange={() => {
                                  if (question.type === "multiple_choice") {
                                    toggleMultiAnswer(
                                      question.id,
                                      option.value,
                                    );
                                  } else {
                                    setSingleAnswer(question.id, option.value);
                                  }
                                }}
                              />
                              <span>
                                <MarkdownInline text={option.label} />
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        );
      })}

      <footer className="actions">
        <button type="submit" disabled={isSubmitting || isLoadingEditSession}>
          {isLoadingEditSession
            ? "Cargando edición..."
            : isSubmitting
              ? "Guardando..."
              : isEditMode
                ? "Actualizar encuesta"
                : "Guardar encuesta"}
        </button>
      </footer>

      {message ? (
        <div
          className={`message-overlay message-overlay--${messageType}`}
          role="alertdialog"
          aria-modal="true"
        >
          <div className="message-card">
            <h3>
              {messageType === "success"
                ? "Registro exitoso"
                : messageType === "warning"
                  ? "Encuesta incompleta"
                  : "Error de guardado"}
            </h3>
            <p>{message}</p>
            <button type="button" onClick={() => setMessage("")}>
              Continuar
            </button>
          </div>
        </div>
      ) : null}
    </form>
  );
};

export default SurveyPage;
