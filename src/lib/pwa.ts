/** Evento no estándar de Chromium que permite lanzar el diálogo de instalación. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

/**
 * Registra el service worker que hace instalable la app y permite abrirla sin
 * conexión. Solo se hace en producción: en desarrollo estorbaría al HMR.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    const swUrl = new URL('sw.js', document.baseURI).href;
    const scope = new URL('./', document.baseURI).href;
    navigator.serviceWorker.register(swUrl, { scope }).catch((error: unknown) => {
      console.warn('No se pudo registrar el service worker:', error);
    });
  });
}

/**
 * Muestra el botón «Instalar» cuando el navegador permite instalar la app y
 * lanza el diálogo nativo al pulsarlo. Llama a `onInstalled` al terminar.
 */
export function setupInstallButton(button: HTMLButtonElement, onInstalled: () => void): void {
  if (window.matchMedia('(display-mode: standalone)').matches) {
    button.hidden = true;
    return;
  }

  let deferredPrompt: BeforeInstallPromptEvent | null = null;

  window.addEventListener('beforeinstallprompt', (event) => {
    // Sin preventDefault() el navegador mostraría su propio aviso; lo guardamos
    // para lanzarlo cuando la persona pulse el botón.
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    button.hidden = false;
  });

  button.addEventListener('click', () => {
    if (!deferredPrompt) return;
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    button.hidden = true;
    promptEvent.prompt().catch(() => {
      // El navegador puede rechazar el diálogo si ya no está disponible.
    });
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    button.hidden = true;
    onInstalled();
  });
}
