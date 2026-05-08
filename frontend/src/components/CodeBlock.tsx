import { Highlight, themes } from "prism-react-renderer";

interface Props {
  code: string;
  language: "tsx" | "html";
}

export function CodeBlock({ code, language }: Props) {
  return (
    <Highlight code={code || ""} language={language} theme={themes.vsDark}>
      {({ className, style, tokens, getLineProps, getTokenProps }) => (
        <pre className={`code-block ${className}`} style={style}>
          {tokens.map((line, i) => (
            <div key={i} {...getLineProps({ line })}>
              <span className="line-no">{i + 1}</span>
              {line.map((token, k) => (
                <span key={k} {...getTokenProps({ token })} />
              ))}
            </div>
          ))}
        </pre>
      )}
    </Highlight>
  );
}
