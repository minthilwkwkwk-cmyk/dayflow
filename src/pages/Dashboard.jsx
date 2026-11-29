import DashboardView from './DashboardView.jsx';
import { toggleInstance } from '../services/instanceService.js';
import { useWeekStart, useCategories, useInstancesBetween, useInstancesOn, useInstancesUpTo, useTasks } from '../hooks/useData.js';
import { addDays, startOfWeek } from '../utils/date.js';

export default function Dashboard({ today, onNavigate }) {
  const weekStartDay = useWeekStart();
  const weekStart = startOfWeek(today, weekStartDay);
  const tasks = useTasks();
  const categories = useCategories();
  const todayInstances = useInstancesOn(today);
  const weekInstances = useInstancesBetween(weekStart, addDays(weekStart, 6));
  const historyInstances = useInstancesUpTo(today);

  if ([tasks, categories, todayInstances, weekInstances, historyInstances].some((x) => x === undefined)) {
    return <p className="py-12 text-center text-sm text-muted" role="status">Memuat…</p>;
  }
  return (
    <DashboardView
      today={today} hour={new Date().getHours()} tasks={tasks} categories={categories}
      todayInstances={todayInstances} weekInstances={weekInstances} historyInstances={historyInstances}
      onToggle={(id) => toggleInstance(id).catch(console.error)} onNavigate={onNavigate} weekStart={weekStartDay}
    />
  );
}
