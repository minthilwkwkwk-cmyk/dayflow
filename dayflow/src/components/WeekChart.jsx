import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

function ChartTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow">
      <p className="font-medium">{d.label}</p>
      <p className="text-muted">{d.total === 0 ? 'Tidak ada tugas' : d.upcoming ? `${d.total} tugas terjadwal` : `${d.completed}/${d.total} selesai (${d.rate}%)`}</p>
    </div>
  );
}

export default function WeekChart({ data, today }) {
  return (
    <div className="h-48 w-full" role="img" aria-label="Grafik persentase tugas selesai per hari minggu ini">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: 'rgb(var(--muted))', fontSize: 12 }} />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} tick={{ fill: 'rgb(var(--muted))', fontSize: 11 }} />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(var(--raised))' }} />
          <Bar dataKey="rate" radius={[6, 6, 0, 0]} isAnimationActive={false}>
            {data.map((d) => <Cell key={d.date} fill="rgb(var(--accent))" fillOpacity={d.date === today ? 1 : 0.55} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
