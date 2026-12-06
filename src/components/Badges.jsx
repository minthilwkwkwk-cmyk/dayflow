import CategoryIcon from './CategoryIcon.jsx';

export function CategoryChip({ name, color = '#94a3b8', icon }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <CategoryIcon name={icon} color={color} />
      {name}
    </span>
  );
}
