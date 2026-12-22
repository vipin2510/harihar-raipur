import React from 'react';

const IC: Record<string, React.ReactNode> = {
  home: <path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  plus: <><circle cx="12" cy="12" r="9" /><path d="M12 8v8M8 12h8" /></>,
  tree: <><path d="M12 21v-6" /><circle cx="12" cy="9" r="6" /></>,
  help: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3.5" /><path d="M5.6 5.6l3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9" /></>,
  cam: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
};

export function Icon({ name }: { name: string }) {
  return <svg className="i" viewBox="0 0 24 24" aria-hidden="true">{IC[name]}</svg>;
}

export function LeafMark() {
  return (
    <svg className="i" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 21v-8" /><path d="M12 13c-4 0-7-3-7-8 5 0 7 3 7 8z" /><path d="M12 13c0-4 3-7 7-7 0 4-3 7-7 7z" />
    </svg>
  );
}

export function Chip({ children, c }: { children: React.ReactNode; c?: string }) {
  return <span className={'chip ' + (c || '')}>{children}</span>;
}
