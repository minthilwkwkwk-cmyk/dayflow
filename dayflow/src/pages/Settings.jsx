import { useState } from 'react';
import AppearanceSettings from '../components/AppearanceSettings.jsx';
import CategoryDeleteDialog from '../components/CategoryDeleteDialog.jsx';
import CategoryForm from '../components/CategoryForm.jsx';
import CategoryList from '../components/CategoryList.jsx';
import DataManagement from '../components/DataManagement.jsx';
import { useCategories, useTasks, useWeekStart } from '../hooks/useData.js';
import { setSetting } from '../services/settingsService.js';

export default function Settings({ today, theme, onThemeChange }) {
  const categories = useCategories();
  const tasks = useTasks();
  const weekStart = useWeekStart();
  const [form, setForm] = useState(null);       // null = tertutup; { category? } = terbuka
  const [toDelete, setToDelete] = useState(null);

  const usage = new Map();
  for (const t of tasks ?? []) usage.set(t.categoryId, (usage.get(t.categoryId) ?? 0) + 1);

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">Pengaturan</h1>
      <AppearanceSettings theme={theme} onThemeChange={onThemeChange} weekStart={weekStart}
        onWeekStartChange={(v) => setSetting('weekStart', v).catch(console.error)} />
      {categories === undefined || tasks === undefined ? (
        <p className="py-6 text-center text-sm text-muted" role="status">Memuat…</p>
      ) : (
        <CategoryList categories={categories} usage={usage} onAdd={() => setForm({})} onEdit={(category) => setForm({ category })} onDelete={setToDelete} />
      )}
      <DataManagement today={today} />
      {form && <CategoryForm category={form.category} today={today} onClose={() => setForm(null)} />}
      {toDelete && <CategoryDeleteDialog category={toDelete} categories={categories} usedBy={usage.get(toDelete.id) ?? 0} today={today} onClose={() => setToDelete(null)} />}
    </div>
  );
}
