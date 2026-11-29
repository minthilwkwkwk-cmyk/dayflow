export default function ProgressBar({ value, label }) {
  const v = value ?? 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={v}
      className="h-2.5 w-full overflow-hidden rounded-full bg-raised">
      <div className="h-full rounded-full bg-accent transition-all duration-300" style={{ width: `${v}%` }} />
    </div>
  );
}
