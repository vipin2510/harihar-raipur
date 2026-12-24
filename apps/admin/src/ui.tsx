import React from 'react';
import { Icon } from '@shared/components/ui';

// The console's one pattern: a row of picture boxes with a number. Tap one to see that list.
export function Boxes({ items, value, onPick }: {
  items: [string, string, string, React.ReactNode?][]; // [key, icon, label, number]
  value?: string;
  onPick?: (k: string) => void;
}) {
  return (
    <div className="boxes">
      {items.map(([k, icon, label, n]) => {
        const body = <><Icon name={icon} /><span>{label}</span>{n != null && <b>{n}</b>}</>;
        return onPick
          ? <button key={k} type="button" className={value === k ? 'on' : ''} aria-pressed={value === k} onClick={() => onPick(k)}>{body}</button>
          : <div key={k}>{body}</div>;
      })}
    </div>
  );
}

// A closed section with a picture, for things needed only now and then.
export function Fold({ icon, title, children }: { icon: string; title: string; children: React.ReactNode }) {
  return (
    <details className="fold">
      <summary><Icon name={icon} /><span>{title}</span></summary>
      <div>{children}</div>
    </details>
  );
}
