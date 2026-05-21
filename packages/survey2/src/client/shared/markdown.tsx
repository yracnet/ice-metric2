import ReactMarkdown from "react-markdown";

export const MarkdownInline = ({ text }: { text: string }) => {
  return (
    <ReactMarkdown
      components={{
        p: ({ children }) => <span>{children}</span>,
      }}
    >
      {text}
    </ReactMarkdown>
  );
};

export const MarkdownLine = ({ text }: { text: string }) => {
  return <ReactMarkdown>{text}</ReactMarkdown>;
};

export const MarkdownBlock = ({ lines }: { lines: string[] }) => {
  return (
    <>
      {lines.map((line, index) => (
        <ReactMarkdown key={`md-line-${index}`}>{line}</ReactMarkdown>
      ))}
    </>
  );
};

export const MarkdownDocument = ({ content }: { content: string }) => {
  return <ReactMarkdown>{content}</ReactMarkdown>;
};
