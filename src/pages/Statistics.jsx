import { useState } from 'react';
import StatisticsView from './StatisticsView.jsx';
import { useWeekStart, useCategories, useInstancesUpTo, useTasks } from '../hooks/useData.js';

export default function Statistics({ today }) {
  const [range, setRange] = useState(30);
  const weekStart = useWeekStart();
  const tasks = useTasks();
  const categories = useCategories();
  const instances = useInstancesUpTo(today);

  if ([tasks, categories, instances].some((x) => x === undefined)) {
    return <p className="py-12 text-center text-sm text-muted" role="status">Memuat…</p>;
  }
  return <StatisticsView today={today} tasks={tasks} categories={categories} instances={instances} range={range} onRangeChange={setRange} weekStart={weekStart} />;
}
