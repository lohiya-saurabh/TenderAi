import React from 'react';

/**
 * Splits a headline into words so each can rise out of its line (`.tp-word`, index.css). Text
 * children split on spaces; element children (a marked word) move as one unit. Use inside an
 * element with `tp-words` (on scroll reveal) or `tp-words-now` (on load).
 */
export const Words: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  let w = 0;
  const out: React.ReactNode[] = [];
  const unit = (node: React.ReactNode, key: string) => (
    <span key={key} className="tp-word">
      <span style={{ '--w': w++ } as React.CSSProperties}>{node}</span>
    </span>
  );
  React.Children.forEach(children, (child, ci) => {
    if (typeof child === 'string') {
      child.split(/(\s+)/).forEach((part, pi) => {
        if (!part) return;
        out.push(/^\s+$/.test(part) ? ' ' : unit(part, `${ci}-${pi}`));
      });
    } else if (child !== null && child !== undefined && child !== false) {
      out.push(unit(child, String(ci)));
    }
  });
  return <>{out}</>;
};
