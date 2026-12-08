import { useState } from 'react';

export function Tooltip({ content, children }) {
  const [visible, setVisible] = useState(false);

  return (
    <span
      className="ui-tooltip-wrap"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
    >
      {children}
      {visible && content && (
        <span className="ui-tooltip" role="tooltip">
          {content}
        </span>
      )}
    </span>
  );
}
