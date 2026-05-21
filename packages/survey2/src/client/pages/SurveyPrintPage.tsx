import { useEffect, useMemo, useRef, useState } from "react";
import html2canvas from "html2canvas";
import { MarkdownDocument } from "../shared/markdown";
import {
  optionsForQuestion,
  surveySections,
  surveySchema,
} from "../shared/surveySchema";

const DRAFT_KEY = "survey:draft:v1";
const LETTER_RATIO = 11 / 8.5;
const EXPORT_SCALE = 1.35;

type DraftShape = {
  participantName?: string;
  answers?: Record<string, unknown>;
};

type PrintableBlockType = "header" | "note" | "section-title" | "question";

type PrintableBlock = {
  type: PrintableBlockType;
  content: string;
};

const readDraft = () => {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw)
      return { participantName: "", answers: {} as Record<string, unknown> };
    const parsed = JSON.parse(raw) as DraftShape;
    return {
      participantName:
        typeof parsed.participantName === "string"
          ? parsed.participantName
          : "",
      answers:
        parsed.answers && typeof parsed.answers === "object"
          ? (parsed.answers as Record<string, unknown>)
          : ({} as Record<string, unknown>),
    };
  } catch {
    return { participantName: "", answers: {} as Record<string, unknown> };
  }
};

const asStringArray = (value: unknown) => {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item));
};

const buildPrintableBlocks = (
  participantName: string,
  answers: Record<string, unknown>,
) => {
  const blocks: PrintableBlock[] = [];
  const headerLines: string[] = [];

  headerLines.push(`**${surveySchema.meta.title}**`);
  if (surveySchema.meta.description?.trim()) {
    headerLines.push("");
    headerLines.push(surveySchema.meta.description);
  }

  headerLines.push("");
  headerLines.push("Fecha: ______________________________");
  headerLines.push(`Nombre: ______________________________`);
  if (participantName.trim()) {
    headerLines.push(`Nombre actual: ${participantName.trim()}`);
  }
  blocks.push({ type: "header", content: headerLines.join("\n") });

  for (const section of surveySections) {
    if (section.type === "note") {
      const noteTitle = section.name?.trim() ?? "";
      if (/^Antes de responder/i.test(noteTitle)) {
        continue;
      }

      const noteLines: string[] = [];
      if (noteTitle) {
        noteLines.push(`**${noteTitle}**`);
      }
      if (section.lines?.length) {
        for (const noteLine of section.lines) {
          if (noteLines.length > 0) {
            noteLines.push("");
          }
          noteLines.push(noteLine);
        }
      }
      if (noteLines.length > 0) {
        blocks.push({ type: "note", content: noteLines.join("\n") });
      }
      continue;
    }

    blocks.push({
      type: "section-title",
      content: `## ${section.code ?? section.id}. ${section.name}`,
    });

    for (const question of section.questions) {
      const questionLines: string[] = [];
      const questionCode = question.code ?? question.id;
      questionLines.push(`**${questionCode}. ${question.text}**`);

      if (question.description?.trim()) {
        questionLines.push("");
        questionLines.push(question.description);
      }

      if (question.type === "text") {
        const value = String(answers[question.id] ?? "").trim();
        questionLines.push("");
        if (value) {
          questionLines.push("Respuesta:");
          questionLines.push(value);
        } else {
          questionLines.push("Respuesta: ______________________________");
        }
        blocks.push({ type: "question", content: questionLines.join("\n") });
        continue;
      }

      const selected =
        question.type === "multiple_choice"
          ? new Set(asStringArray(answers[question.id]))
          : new Set([String(answers[question.id] ?? "")]);

      const markerChecked = question.type === "multiple_choice" ? "☑" : "◉";
      const markerUnchecked = question.type === "multiple_choice" ? "☐" : "◯";

      questionLines.push("");
      for (const option of optionsForQuestion(question.id)) {
        const checked = selected.has(option.value);
        questionLines.push(
          `- ${checked ? markerChecked : markerUnchecked} ${option.label}`,
        );
      }
      blocks.push({ type: "question", content: questionLines.join("\n") });
    }
  }

  return blocks;
};

const SurveyPrintPage = () => {
  const { participantName, answers } = useMemo(() => readDraft(), []);
  const blocks = useMemo(
    () => buildPrintableBlocks(participantName, answers),
    [participantName, answers],
  );
  const [copyMessage, setCopyMessage] = useState("");
  const [pages, setPages] = useState<number[][]>([]);
  const [pageHeight, setPageHeight] = useState(0);
  const pagesHostRef = useRef<HTMLDivElement | null>(null);
  const measureRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<Record<number, HTMLElement | null>>({});

  useEffect(() => {
    const calculatePages = () => {
      const host = pagesHostRef.current;
      const measure = measureRef.current;
      if (!host || !measure) {
        setPages(blocks.length ? [blocks.map((_, index) => index)] : []);
        setPageHeight(0);
        return;
      }

      const width = host.clientWidth;
      if (!width) {
        setPages(blocks.length ? [blocks.map((_, index) => index)] : []);
        setPageHeight(0);
        return;
      }

      measure.style.width = `${width}px`;
      const pageHeightPx = width * LETTER_RATIO;
      setPageHeight(pageHeightPx);

      const blockElements = Array.from(
        measure.querySelectorAll<HTMLElement>("[data-print-block-index]"),
      ).sort(
        (a, b) =>
          Number(a.dataset.printBlockIndex) - Number(b.dataset.printBlockIndex),
      );

      if (!blockElements.length) {
        setPages([]);
        return;
      }

      const measuredBlocks = blockElements.map((blockElement) => {
        const index = Number(blockElement.dataset.printBlockIndex);
        return {
          index,
          height: blockElement.offsetHeight,
          isSectionTitle: blocks[index]?.type === "section-title",
        };
      });

      const nextPages: number[][] = [];
      let currentPage: number[] = [];
      let currentHeight = 0;

      for (let i = 0; i < measuredBlocks.length; i += 1) {
        const block = measuredBlocks[i];
        const nextBlock = measuredBlocks[i + 1];

        // Avoid leaving a section title orphaned at the end of a page.
        if (block.isSectionTitle && nextBlock) {
          const headingPlusNext = block.height + nextBlock.height;
          const cannotFitHeadingAndNextTogether =
            currentPage.length > 0 &&
            currentHeight + headingPlusNext > pageHeightPx;

          if (cannotFitHeadingAndNextTogether) {
            nextPages.push(currentPage);
            currentPage = [];
            currentHeight = 0;
          }
        }

        const exceedsCurrentPage =
          currentPage.length > 0 && currentHeight + block.height > pageHeightPx;

        if (exceedsCurrentPage) {
          nextPages.push(currentPage);
          currentPage = [block.index];
          currentHeight = block.height;
          continue;
        }

        currentPage.push(block.index);
        currentHeight += block.height;
      }

      if (currentPage.length) {
        nextPages.push(currentPage);
      }

      setPages(nextPages);
    };

    const raf = window.requestAnimationFrame(calculatePages);
    const handleResize = () => calculatePages();
    window.addEventListener("resize", handleResize);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", handleResize);
    };
  }, [blocks]);

  const onCopyPageAsPng = async (pageIndex: number) => {
    const page = pageRefs.current[pageIndex];
    if (!page) {
      setCopyMessage("No se encontró la página para copiar.");
      return;
    }

    try {
      const outputCanvas = await html2canvas(page, {
        backgroundColor: "#ffffff",
        scale: EXPORT_SCALE,
      });

      const blob = await new Promise<Blob | null>((resolve) =>
        outputCanvas.toBlob(resolve, "image/png"),
      );

      if (!blob) {
        setCopyMessage("No se pudo generar la imagen.");
        return;
      }

      const filename = `encuesta-pagina-${pageIndex + 1}`;

      if (
        navigator.clipboard &&
        window.ClipboardItem &&
        navigator.clipboard.write
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": blob }),
        ]);
        setCopyMessage(`Página ${pageIndex + 1} copiada como PNG.`);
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
    } catch {
      setCopyMessage("No se pudo copiar la página. Intenta nuevamente.");
    }
  };

  return (
    <main className="app-shell print-md-shell">
      <div className="print-md-toolbar" data-export-hide="true">
        <button type="button" onClick={() => window.print()}>
          Imprimir
        </button>
      </div>

      <div className="print-md-copy-pages" data-export-hide="true">
        {pages.map((_, index) => (
          <button
            key={`copy-page-${index + 1}`}
            type="button"
            onClick={() => void onCopyPageAsPng(index)}
          >
            Copiar página {index + 1} en PNG
          </button>
        ))}
        {copyMessage ? <p>{copyMessage}</p> : null}
      </div>

      <div className="print-md-pages" ref={pagesHostRef}>
        {pages.map((pageBlockIndexes, pageIndex) => (
          <article
            key={`print-page-${pageIndex + 1}`}
            className="print-md-document print-md-page"
            style={pageHeight ? { minHeight: `${pageHeight}px` } : undefined}
            ref={(el) => {
              pageRefs.current[pageIndex] = el;
            }}
          >
            <div className="print-md-page-inner">
              {pageBlockIndexes.map((blockIndex) => (
                <section
                  key={`print-block-page-${pageIndex + 1}-${blockIndex}`}
                  className={`print-md-block print-md-block--${blocks[blockIndex].type}`}
                >
                  <MarkdownDocument content={blocks[blockIndex].content} />
                </section>
              ))}
            </div>
          </article>
        ))}
      </div>

      <div className="print-md-measure" aria-hidden="true">
        <article ref={measureRef} className="print-md-document">
          <div className="print-md-page-inner">
            {blocks.map((block, index) => (
              <section
                key={`print-measure-block-${index}`}
                className={`print-md-block print-md-block--${block.type}`}
                data-print-block-index={index}
              >
                <MarkdownDocument content={block.content} />
              </section>
            ))}
          </div>
        </article>
      </div>
    </main>
  );
};

export default SurveyPrintPage;
