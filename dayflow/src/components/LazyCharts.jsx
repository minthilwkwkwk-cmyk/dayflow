import { Suspense, lazy } from 'react';

const WeekChartImpl = lazy(() => import('./WeekChart.jsx'));
const TrendChartImpl = lazy(() => import('./TrendChart.jsx'));

// Kerangka setinggi grafik asli agar tata letak tidak bergeser saat grafik muncul.
const Skeleton = ({ height }) => <div className={`${height} w-full animate-pulse rounded-xl bg-raised`} role="status" aria-label="Memuat grafik" />;

export const WeekChart = (props) => (
  <Suspense fallback={<Skeleton height="h-48" />}><WeekChartImpl {...props} /></Suspense>
);
export const TrendChart = (props) => (
  <Suspense fallback={<Skeleton height="h-56" />}><TrendChartImpl {...props} /></Suspense>
);
