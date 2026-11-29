import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/index.css';
import App from './App.jsx';
import { seedIfNeeded } from './db/seed.js';
import { syncInstances } from './services/instanceService.js';
import { toDateStr } from './utils/date.js';

const root = createRoot(document.getElementById('root'));

async function boot() {
  try {
    await seedIfNeeded();
    await syncInstances(toDateStr());
    root.render(<StrictMode><App /></StrictMode>);
    // Data hanya ada di perangkat ini: minta browser agar tidak membersihkannya saat penyimpanan menipis.
    navigator.storage?.persist?.().catch(() => {});
  } catch (err) {
    console.error(err);
    root.render(
      <p style={{ padding: 24, fontFamily: 'sans-serif' }}>
        Penyimpanan lokal tidak dapat dibuka. Pastikan browser mengizinkan penyimpanan situs
        (bukan mode privat ketat), lalu muat ulang.
      </p>
    );
  }
}
boot();
