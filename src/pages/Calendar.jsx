import { useState } from 'react';
import CalendarView from './CalendarView.jsx';
import { toggleInstance } from '../services/instanceService.js';
import { useWeekStart, useCategories, useInstancesBetween, useTasks } from '../hooks/useData.js';
import { gridRange } from '../utils/calendar.js';
import { monthOf, monthStart } from '../utils/date.js';

export default function Calendar({ today }) {
  const [ym, setYm] = useState(monthOf(today));
  const [selected, setSelected] = useState(today);
  const weekStart = useWeekStart();
  const { from, to } = gridRange(ym, weekStart);
  const tasks = useTasks();
  const categories = useCategories();
  const instances = useInstancesBetween(from, to);

  if ([tasks, categories, instances].some((x) => x === undefined)) {
    return <p className="py-12 text-center text-sm text-muted" role="status">Memuat…</p>;
  }
  const changeMonth = (next) => { setYm(next); setSelected(next === monthOf(today) ? today : monthStart(next)); };
  const select = (date) => { if (monthOf(date) !== ym) setYm(monthOf(date)); setSelected(date); };

  return (
    <CalendarView ym={ym} today={today} weekStart={weekStart} instances={instances} tasks={tasks} categories={categories}
      selected={selected} onSelect={select} onMonthChange={changeMonth} onToday={() => changeMonth(monthOf(today))}
      onToggle={(id) => toggleInstance(id).catch(console.error)} />
  );
}
