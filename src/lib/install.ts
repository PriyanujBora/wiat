import { Platform } from 'react-native';
import { create } from 'zustand';
import { useLedger } from '@/store/ledger';

/**
 * Web only: whether wiat can be added to the Home Screen, and how. Chrome on Android
 * fires `beforeinstallprompt` once, early in the page load, so this module listens from
 * the moment it is imported (the root layout imports it).
 */

type InstallPromptEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

/** `prompt`: the browser can show its own install dialog. `ios`: the user adds it from the Share menu. */
export type InstallMethod = 'prompt' | 'ios' | null;

type InstallState = { method: InstallMethod; dismissed: boolean };

const DISMISSED_KEY = 'wiat_install_banner_dismissed';

let deferredPrompt: InstallPromptEvent | null = null;

function isWeb(): boolean {
  return Platform.OS === 'web' && typeof window !== 'undefined';
}

function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia?.('(display-mode: standalone)').matches || nav.standalone === true;
}

function isIOSDevice(): boolean {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac; touch support gives it away.
  return /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function initialMethod(): InstallMethod {
  if (!isWeb() || isStandalone()) return null;
  return isIOSDevice() ? 'ios' : null;
}

export const useInstall = create<InstallState>()(() => ({
  method: initialMethod(),
  dismissed: isWeb() && wasBannerDismissed(),
}));

/** The Home Screen card shows after the first meal, until installed or dismissed. */
export function useInstallCardVisible(): boolean {
  const method = useInstall((s) => s.method);
  const dismissed = useInstall((s) => s.dismissed);
  const hasLogged = useLedger((s) => s.entries.length > 0);
  return Boolean(method) && !dismissed && hasLogged;
}

if (isWeb()) {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // keep Chrome's mini-infobar away; the banner offers it at a better moment
    deferredPrompt = event as InstallPromptEvent;
    useInstall.setState({ method: 'prompt' });
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    useInstall.setState({ method: null });
  });
}

/** Shows the browser's install dialog. Resolves true when the user installed. */
export async function promptInstall(): Promise<boolean> {
  const event = deferredPrompt;
  if (!event) return false;
  deferredPrompt = null;
  await event.prompt();
  const { outcome } = await event.userChoice;
  useInstall.setState({ method: null });
  return outcome === 'accepted';
}

function wasBannerDismissed(): boolean {
  try {
    return window.localStorage.getItem(DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function dismissBanner(): void {
  useInstall.setState({ dismissed: true });
  try {
    window.localStorage.setItem(DISMISSED_KEY, '1');
  } catch {
    // Storage unavailable: the banner just comes back next visit.
  }
}
