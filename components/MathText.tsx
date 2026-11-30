import type { ReactNode } from "react";

interface MathCall {
  content: string;
  end: number;
}

function findClosingParen(value: string, open: number): number {
  let depth = 0;
  for (let i = open; i < value.length; i += 1) {
    if (value[i] === "(") depth += 1;
    if (value[i] === ")") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function readMathCall(value: string, start: number, name: "sqrt" | "root"): MathCall | null {
  if (start > 0 && /[\w]/.test(value[start - 1])) return null;
  const match = value.slice(start).match(new RegExp(`^\\\\?${name}\\s*\\(`, "i"));
  if (!match) return null;

  const open = start + match[0].lastIndexOf("(");
  const close = findClosingParen(value, open);
  if (close < 0) return null;
  return { content: value.slice(open + 1, close), end: close + 1 };
}

function splitRootArguments(value: string): [string, string] | null {
  let depth = 0;
  for (let i = 0; i < value.length; i += 1) {
    if (value[i] === "(") depth += 1;
    else if (value[i] === ")") depth -= 1;
    else if (value[i] === "," && depth === 0) {
      return [value.slice(0, i).trim(), value.slice(i + 1).trim()];
    }
  }
  return null;
}

function readScript(value: string, start: number): MathCall | null {
  const open = value[start + 1];
  if (open === "(" || open === "{") {
    const closeChar = open === "(" ? ")" : "}";
    let depth = 0;
    for (let i = start + 1; i < value.length; i += 1) {
      if (value[i] === open) depth += 1;
      if (value[i] === closeChar) {
        depth -= 1;
        if (depth === 0) return { content: value.slice(start + 2, i), end: i + 1 };
      }
    }
    return null;
  }

  const simpleScript = value.slice(start + 1).match(/^[+-]?(?:\d+(?:\.\d+)?|[A-Za-z]+)/);
  return simpleScript ? { content: simpleScript[0], end: start + 1 + simpleScript[0].length } : null;
}

function renderNotation(value: string): ReactNode {
  const parts: ReactNode[] = [];
  let plain = "";
  let key = 0;
  const flush = () => {
    if (plain) {
      parts.push(plain);
      plain = "";
    }
  };

  for (let i = 0; i < value.length;) {
    const rootCall = readMathCall(value, i, "root");
    if (rootCall) {
      const args = splitRootArguments(rootCall.content);
      if (args) {
        flush();
        parts.push(
          <span key={key++}>
            <sup className="align-super text-[0.65em] leading-none">{renderNotation(args[0])}</sup>
            √({renderNotation(args[1])})
          </span>
        );
        i = rootCall.end;
        continue;
      }
    }

    const sqrtCall = readMathCall(value, i, "sqrt");
    if (sqrtCall) {
      flush();
      parts.push(<span key={key++}>√({renderNotation(sqrtCall.content)})</span>);
      i = sqrtCall.end;
      continue;
    }

    if (value[i] === "^" || (value[i] === "_" && value[i + 1] === "(")) {
      const script = readScript(value, i);
      if (script) {
        flush();
        const Element = value[i] === "^" ? "sup" : "sub";
        parts.push(
          <Element key={key++} className="text-[0.72em] leading-none">
            {renderNotation(script.content)}
          </Element>
        );
        i = script.end;
        continue;
      }
    }

    plain += value[i];
    i += 1;
  }

  flush();
  return <>{parts}</>;
}

/** Displays the plain-text math conventions produced by document import as readable notation. */
export default function MathText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <span className={["whitespace-pre-line", className].filter(Boolean).join(" ")}>
      {renderNotation(text)}
    </span>
  );
}
