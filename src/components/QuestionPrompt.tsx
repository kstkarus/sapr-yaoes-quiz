import React from 'react';

interface QuestionPromptProps {
  prompt: string;
  headingTag?: 'h2' | 'h3';
  className?: string;
}

const VHDL_LINE_PATTERN =
  /^(\s+|.*(<=|=>|:=|;\s*$)|(?:signal|variable|constant|type|subtype|entity|architecture|component|process|begin|end|if|elsif|else|case|when|for|loop|while|port|generic|library|use|wait|function|procedure|return)\b)/i;

export const QuestionPrompt: React.FC<QuestionPromptProps> = ({
  prompt,
  headingTag = 'h2',
  className = 'question-prompt',
}) => {
  if (!prompt.includes('\n')) {
    return headingTag === 'h3' ? (
      <h3 className={className}>{prompt}</h3>
    ) : (
      <h2 className={className}>{prompt}</h2>
    );
  }

  const lines = prompt.split('\n');
  const firstLine = lines[0]?.trim() ?? '';
  const tailLines = lines.slice(1);

  const blocks: Array<{ kind: 'code' | 'text'; content: string }> = [];
  let codeBuffer: string[] = [];
  let textBuffer: string[] = [];

  const flushCode = () => {
    if (codeBuffer.length > 0) {
      const joined = codeBuffer.join('\n').trimEnd();
      if (joined.trim()) {
        blocks.push({ kind: 'code', content: joined });
      }
      codeBuffer = [];
    }
  };

  const flushText = () => {
    if (textBuffer.length > 0) {
      const joined = textBuffer.join('\n').trim();
      if (joined) {
        blocks.push({ kind: 'text', content: joined });
      }
      textBuffer = [];
    }
  };

  for (const line of tailLines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (codeBuffer.length > 0) codeBuffer.push('');
      continue;
    }

    if (VHDL_LINE_PATTERN.test(line)) {
      flushText();
      codeBuffer.push(line);
    } else {
      flushCode();
      textBuffer.push(trimmed);
    }
  }
  flushCode();
  flushText();

  const Heading = headingTag === 'h3' ? 'h3' : 'h2';

  return (
    <div className="prompt-group">
      <Heading className={className}>{firstLine}</Heading>
      {blocks.map((block, idx) =>
        block.kind === 'code' ? (
          <pre key={idx} className="code-snippet">
            <code>{block.content}</code>
          </pre>
        ) : (
          <p key={idx} className="prompt-subtext">
            {block.content}
          </p>
        ),
      )}
    </div>
  );
};
