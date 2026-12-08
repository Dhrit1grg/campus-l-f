import { Check } from 'lucide-react';

export function Stepper({ steps = [], current = 0 }) {
  return (
    <ol className="ui-stepper" aria-label="Progress">
      {steps.map((label, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <li
            key={label}
            className={`ui-step ${active ? 'ui-step--active' : ''} ${done ? 'ui-step--done' : ''}`}
            style={{ listStyle: 'none', flex: index < steps.length - 1 ? 1 : 'initial' }}
          >
            <span className="ui-step__dot">{done ? <Check size={14} /> : index + 1}</span>
            <span>{label}</span>
            {index < steps.length - 1 && <span className="ui-step__line" aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}
