import { PRIORITIES } from '../utils/constants.js';
import CategoryIcon from './CategoryIcon.jsx';

const STYLE = { high: 'bg-danger/15 text-danger', medium: 'bg-warn/15 text-warn', low: 'bg-muted/15 text-muted' };

export function PriorityBadge({ priority }) {
  const p = PRIORITIES[priority];
  if (!p) return null;
  return <span className={`rounded-md px-1.5 py-0.5 text-xs font-medium ${STYLE[priority]}`}>{p.label}</span>;
}

export function CategoryChip({ name, color = '#94a3b8', icon }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <CategoryIcon name={icon} color={color} />
      {name}
    </span>
  );
}
