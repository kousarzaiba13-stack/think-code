import React from 'react';

interface FormattedTextProps {
  text: string;
  codeClassName?: string;
}

export const FormattedText: React.FC<FormattedTextProps> = ({
  text,
  codeClassName = 'font-[family-name:var(--font-code)] text-[12px] bg-light-surface/80 px-1.5 py-0.5 rounded-[4px] border border-light-outline/60',
}) => {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
          return (
            <code key={idx} className={codeClassName}>
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
};
