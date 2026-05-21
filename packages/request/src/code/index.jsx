import { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { prism } from "react-syntax-highlighter/dist/esm/styles/prism";
import styled from "styled-components";
import { files } from "./files";

const normalizeType = (type) => {
  const t = String(type ?? "text").toLowerCase();
  // Special layout types are handled outside the highlighter.
  if (t === "array" || t === "varray") return "text";

  // Common aliases and misspellings.
  if (t === "js") return "javascript";
  if (t === "ts") return "typescript";
  if (t === "py" || t === "phyton") return "python";
  if (t === "sh" || t === "shell") return "bash";
  if (t === "yml") return "yaml";
  if (t === "md") return "markdown";
  if (t === "c#") return "csharp";
  if (t === "rb") return "ruby";
  if (t === "ps1") return "powershell";
  if (t === "docker") return "dockerfile";
  if (t === "url") return "bash";
  // Default: allow any highlighter-supported language token.
  return t;
};

const getTypeLabel = (entry) => {
  const label = entry?.typeLabel;
  if (typeof label === "string" && label.trim()) return label.trim();
  return normalizeType(entry?.type);
};

const Page = styled.section`
  width: 8.5in;
  max-width: 100%;
  margin: 0 auto;
  padding: 1in;
  box-sizing: border-box;
  display: grid;
  gap: 12px;
  background: #fff;
`;

const Card = styled.article`
  border: 2px solid #111;
  border-radius: 0;
  overflow: hidden;
  background: #fff;
`;

const MainContainer = styled.div`
  &.normal {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: min-content 1fr;
    gap: 0;
    grid-auto-flow: row;
    grid-template-areas:
      "name type"
      "content content";
  }

  &.array-item {
    display: grid;
    grid-template-columns: 1fr 1fr;
    grid-template-rows: 1fr min-content;
    gap: 0;
    grid-auto-flow: row;
    grid-template-areas:
      "content content"
      "name type";
    min-height: 100%;
  }

  .name {
    grid-area: name;
    padding: 4px 8px;
    font-size: 12px;
    font-weight: 700;
    border-bottom: 1px solid #111;
  }

  .type {
    grid-area: type;
    padding: 4px 8px;
    font-size: 11px;
    opacity: 0.85;
    text-align: right;
    border-bottom: 1px solid #111;
  }

  &.array-item .name,
  &.array-item .type {
    border-top: 1px solid #111;
    border-bottom: none;
  }

  .content {
    grid-area: content;
  }
`;

const ActionRow = styled.div`
  display: flex;
  justify-content: flex-end;
  padding: 4px 8px;
  border-top: 1px solid #111;
  background: #fff;
`;

const ActionLink = styled.a`
  font-size: 12px;
  color: #111;
  text-decoration: underline;
  cursor: pointer;
`;

const ArrayContent = styled.div`
  padding: 8px;
`;

const ArrayItemsGrid = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(var(--cols, 2), minmax(0, 1fr));
  align-items: stretch;
`;

const FloatingCard = styled.article`
  border: 1px solid #111;
  background: #fff;
  border-radius: 0;
  overflow: hidden;
  min-height: 100%;
`;

const codeStyle = {
  margin: 0,
  padding: 12,
  color: "#111",
  background: "#fff",
  fontSize: 12,
  lineHeight: 1.45,
  overflowX: "auto",
};

const copyNodeAsImage = async (node, fileName = "codigo") => {
  const { default: html2canvas } = await import("html2canvas");

  const canvas = await html2canvas(node, {
    backgroundColor: "#ffffff",
    scale: Math.max(2, window.devicePixelRatio || 1),
    useCORS: true,
    logging: false,
    ignoreElements: (element) =>
      element?.getAttribute?.("data-no-capture") === "true",
  });

  const blob = await new Promise((resolve) => {
    canvas.toBlob(resolve, "image/png");
  });

  if (!blob) return;

  if (navigator.clipboard?.write && typeof ClipboardItem !== "undefined") {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    return;
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName.replace(/\s+/g, "-").toLowerCase()}.png`;
  link.click();
  URL.revokeObjectURL(url);
};

const CodeBlock = ({ block, showCopy = true }) => {
  const [isCopying, setIsCopying] = useState(false);
  const type = normalizeType(block.type);
  const typeLabel = getTypeLabel(block);

  const copyCode = async (event) => {
    if (isCopying) return;
    setIsCopying(true);
    try {
      const node = event.currentTarget.closest("[data-code-block='true']");
      if (!node) return;
      await copyNodeAsImage(node, block.name || "codigo");
    } catch (error) {
      console.error(error);
    } finally {
      window.setTimeout(() => setIsCopying(false), 500);
    }
  };

  return (
    <Card data-code-block="true">
      <MainContainer className="normal">
        <div className="name">{block.name}</div>
        <div className="type">{typeLabel}</div>
        <div className="content">
          <SyntaxHighlighter
            language={type}
            style={prism}
            customStyle={codeStyle}
            showLineNumbers={false}
            wrapLongLines
          >
            {(block.content ?? "").trim()}
          </SyntaxHighlighter>
        </div>
      </MainContainer>
      {showCopy ? (
        <ActionRow data-no-capture="true">
          <ActionLink
            href="#"
            onClick={(event) => {
              event.preventDefault();
              void copyCode(event);
            }}
          >
            {isCopying ? "Copiando..." : "Copiar imagen"}
          </ActionLink>
        </ActionRow>
      ) : null}
    </Card>
  );
};

const BlockRow = ({ items, columns = 2 }) => {
  return (
    <ArrayItemsGrid style={{ "--cols": columns }}>
      {items.map((item, index) => {
        const type = normalizeType(item.type);
        const typeLabel = getTypeLabel(item);
        return (
          <FloatingCard key={`${item.name}-${index}`}>
            <MainContainer className="array-item">
              <div className="content">
                <SyntaxHighlighter
                  language={type}
                  style={prism}
                  customStyle={codeStyle}
                  showLineNumbers={false}
                  wrapLongLines
                >
                  {(item.content ?? "").trim()}
                </SyntaxHighlighter>
              </div>
              <div className="name">{item.name}</div>
              <div className="type">{typeLabel}</div>
            </MainContainer>
          </FloatingCard>
        );
      })}
    </ArrayItemsGrid>
  );
};

const ArrayBlock = ({ entry, columns = 2 }) => {
  const [isCopying, setIsCopying] = useState(false);
  const entryTypeLabel = getTypeLabel(entry);

  const copyGroup = async (event) => {
    if (isCopying) return;
    setIsCopying(true);
    try {
      const node = event.currentTarget.closest("[data-array-card='true']");
      if (!node) return;
      await copyNodeAsImage(node, entry.name || "bloques");
    } catch (error) {
      console.error(error);
    } finally {
      window.setTimeout(() => setIsCopying(false), 500);
    }
  };

  return (
    <Card data-array-card="true">
      <MainContainer className="normal">
        <div className="name">{entry.name}</div>
        <div className="type">{entry.typeLabel ? entryTypeLabel : ""}</div>
        <div className="content">
          <ArrayContent>
            <BlockRow items={entry.items} columns={columns} />
          </ArrayContent>
        </div>
      </MainContainer>
      <ActionRow data-no-capture="true">
        <ActionLink
          href="#"
          onClick={(event) => {
            event.preventDefault();
            void copyGroup(event);
          }}
        >
          {isCopying ? "Copiando..." : "Copiar imagen"}
        </ActionLink>
      </ActionRow>
    </Card>
  );
};

export const Code = () => {
  return (
    <Page>
      {files.map((entry, index) => {
        if (
          (entry.type === "array" || entry.type === "varray") &&
          Array.isArray(entry.items)
        ) {
          return (
            <ArrayBlock
              key={`${entry.name}-${index}`}
              entry={entry}
              columns={entry.type === "varray" ? 1 : 2}
            />
          );
        }

        return <CodeBlock key={`${entry.name}-${index}`} block={entry} />;
      })}
    </Page>
  );
};
