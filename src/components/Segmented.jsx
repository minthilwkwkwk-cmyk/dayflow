export default function Segmented({ label, value, onChange, options }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-raised p-1">
      {options.map(([v, text]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={`min-h-9 rounded-lg px-2 text-sm font-medium transition-colors ${value === v ? 'bg-accent text-white' : 'text-muted'}`}>
          {text}
        </button>
      ))}
    </div>
  );
}
