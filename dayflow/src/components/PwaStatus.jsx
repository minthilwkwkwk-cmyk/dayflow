import { useRegisterSW } from 'virtual:pwa-register/react';
import PwaBanner from './PwaBanner.jsx';

const CEK_PEMBARUAN_MS = 60 * 60 * 1000;

/** Mendaftarkan service worker (virtual module dari vite-plugin-pwa) dan menampilkan statusnya. */
export default function PwaStatus() {
  const { offlineReady: [offlineReady, setOfflineReady], needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) setInterval(() => registration.update().catch(() => {}), CEK_PEMBARUAN_MS);
    },
    onRegisterError(error) { console.error('Service worker gagal didaftarkan:', error); },
  });
  const dismiss = () => { setOfflineReady(false); setNeedRefresh(false); };
  return <PwaBanner offlineReady={offlineReady} needRefresh={needRefresh} onUpdate={() => updateServiceWorker(true)} onDismiss={dismiss} />;
}
