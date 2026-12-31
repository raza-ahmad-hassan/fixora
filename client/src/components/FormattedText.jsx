import React from 'react';

// Safely renders **bold** and `code` inline markdown as React elements (no innerHTML)
export default function FormattedText({ text = '' }) {
  const parts = String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={idx}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code
              key={idx}
              style={{
                background: 'rgba(91,155,245,0.12)',
                padding: '1px 5px',
                borderRadius: 4,
                fontSize: '0.92em',
              }}
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}
