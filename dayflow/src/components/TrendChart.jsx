import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatShortDate } from '../utils/format.js';

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow">
      <p className="font-medium">{formatShortDate(d.date)}</p>
      <p className="text-muted">{d.total === 0 ? 'Tidak ada tugas' : `${d.completed}/${d.total} selesai (${d.rate}%)`}</p>
    </div>
  );
}

/** Hari tanpa tugas tidak digambar (rate null); garis menyambung antar hari yang punya data. */
export default function TrendChart({ data }) {
  return (
    <div className="h-56 w-full" role="img" aria-label="Grafik tren persentase tugas selesai per hari">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
          <CartesianGrid vertical={false} stroke="rgb(var(--line))" />
          <XAxis dataKey="date" tickFormatter={(d) => d.slice(8)} minTickGap={16} tickLine={false} axisLine={false} tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }} />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }} />
          <Tooltip content={<ChartTooltip />} />
          <Line type="monotone" dataKey="rate" connectNulls stroke="rgb(var(--accent))" strokeWidth={2} dot={{ r: 3, fill: 'rgb(var(--accent))' }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
