import { Moon, Sun } from 'lucide-react';
import Segmented from './Segmented.jsx';

const THEMES = [['dark', 'Gelap', Moon], ['light', 'Terang', Sun]];

export default function AppearanceSettings({ theme, onThemeChange, weekStart, onWeekStartChange }) {
  return (
    <section className="card flex flex-col gap-4" aria-labelledby="set-appearance">
      <h2 id="set-appearance" className="font-semibold">Tampilan</h2>
      <div>
        <p className="mb-1.5 text-sm font-medium">Tema</p>
        <div role="radiogroup" aria-label="Tema" className="grid max-w-xs grid-cols-2 gap-2">
          {THEMES.map(([value, label, Icon]) => (
            <button key={value} type="button" role="radio" aria-checked={theme === value} onClick={() => onThemeChange(value)}
              className={theme === value ? 'btn-primary' : 'btn-ghost'}>
              <Icon size={16} aria-hidden /> {label}
            </button>
          ))}
        </div>
      </div>
      <div className="max-w-xs">
        <p className="mb-1.5 text-sm font-medium">Awal minggu</p>
        <Segmented label="Awal minggu" value={weekStart} onChange={onWeekStartChange} options={[[1, 'Senin'], [0, 'Minggu']]} />
      </div>
    </section>
  );
}
