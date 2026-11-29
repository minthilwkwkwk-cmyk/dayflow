import { useEffect } from 'react';
import Layout from './components/Layout.jsx';
import PwaStatus from './components/PwaStatus.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Tasks from './pages/Tasks.jsx';
import Calendar from './pages/Calendar.jsx';
import Statistics from './pages/Statistics.jsx';
import Settings from './pages/Settings.jsx';
import { useHashRoute } from './hooks/useHashRoute.js';
import { useTheme } from './hooks/useTheme.js';
import { useToday } from './hooks/useToday.js';
import { syncInstances } from './services/instanceService.js';

export default function App() {
  const [route, navigate] = useHashRoute();
  const [theme, setTheme] = useTheme();
  const today = useToday();

  // Saat tanggal berganti (tengah malam / aplikasi dibuka kembali): lengkapi instance. Idempotent.
  useEffect(() => { syncInstances(today).catch(console.error); }, [today]);

  const pages = {
    dashboard: <Dashboard today={today} onNavigate={navigate} />,
    tasks: <Tasks today={today} />,
    calendar: <Calendar today={today} />,
    statistics: <Statistics today={today} />,
    settings: <Settings today={today} theme={theme} onThemeChange={setTheme} />,
  };
  return (
    <>
      <Layout route={route} onNavigate={navigate}>{pages[route]}</Layout>
      <PwaStatus />
    </>
  );
}
