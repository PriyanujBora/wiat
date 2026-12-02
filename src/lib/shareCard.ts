import { Platform, Share } from 'react-native';
import { light } from '@/theme/tokens';

/** What the share card shows, already rounded or formatted by the caller where that matters. */
export type ShareData = {
  dateLabel: string;
  calories: number;
  calorieGoal: number;
  protein: number;
  proteinGoal: number;
  fiber: number;
  fiberGoal: number;
  streak: number;
  name?: string;
};

const WIDTH = 1080;
const HEIGHT = 1350;
const MARGIN = 80;
const RING = { cx: 540, cy: 520, r: 220, stroke: 44 };
const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = '-apple-system, Roboto, Helvetica, Arial, sans-serif';
const FILE_NAME = 'wiat-day.png';

/**
 * The address printed on the card and in the message, or undefined when there is none.
 * EXPO_PUBLIC_SITE_URL should be set to the deployed address for native builds; web falls
 * back to its own origin. Localhost is never printed.
 */
function siteUrl(): string | undefined {
  const fromEnv = process.env.EXPO_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  const candidate = fromEnv || (typeof window !== 'undefined' ? window.location?.origin : undefined);
  if (!candidate || !/^https?:\/\//i.test(candidate)) return undefined;
  if (/^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(candidate)) return undefined;
  return candidate;
}

/**
 * Drawn outside the app theme, so the card uses the light palette directly rather than
 * the hook. Nothing here touches the DOM, so the module is safe to import on native.
 */
const palette = light;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function formatWhole(n: number): string {
  return Math.round(n).toLocaleString('en-IN');
}

function text(
  x: number,
  y: number,
  size: number,
  family: string,
  fill: string,
  content: string,
  anchor: 'start' | 'middle' = 'middle',
): string {
  return `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" fill="${fill}" text-anchor="${anchor}">${escapeXml(content)}</text>`;
}

/** The 1080 x 1350 share card (Instagram portrait) as an SVG document. */
export function buildShareSvg(data: ShareData): string {
  const progress = data.calorieGoal > 0 ? Math.min(Math.max(data.calories / data.calorieGoal, 0), 1) : 0;
  const circumference = 2 * Math.PI * RING.r;
  const ringBase = `fill="none" stroke-width="${RING.stroke}"`;
  const arc =
    progress > 0
      ? `<circle cx="${RING.cx}" cy="${RING.cy}" r="${RING.r}" ${ringBase} stroke="${palette.accent}" stroke-linecap="round" stroke-dasharray="${(circumference * progress).toFixed(2)} ${circumference.toFixed(2)}" transform="rotate(-90 ${RING.cx} ${RING.cy})"/>`
      : '';

  const dateLine = data.name ? `${data.name}'s day · ${data.dateLabel}` : data.dateLabel;
  const url = siteUrl();
  const footer = url ? `Logged with wiat · ${url.replace(/^https?:\/\//i, '')}` : 'Logged with wiat';
  const leftX = 300;
  const rightX = 780;

  const parts = [
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="${palette.background}"/>`,
    text(MARGIN, 150, 64, SERIF, palette.ink, 'wiat', 'start'),
    text(MARGIN, 215, 36, SANS, palette.inkSecondary, dateLine, 'start'),
    `<circle cx="${RING.cx}" cy="${RING.cy}" r="${RING.r}" ${ringBase} stroke="${palette.track}"/>`,
    arc,
    text(RING.cx, 530, 120, SERIF, palette.ink, formatWhole(data.calories)),
    text(RING.cx, 590, 32, SANS, palette.inkSecondary, `of ${formatWhole(data.calorieGoal)} kcal`),
    text(leftX, 930, 88, SERIF, palette.protein, `${formatWhole(data.protein)} g`),
    text(leftX, 990, 30, SANS, palette.inkSecondary, `protein · goal ${formatWhole(data.proteinGoal)} g`),
    text(rightX, 930, 88, SERIF, palette.fiber, `${formatWhole(data.fiber)} g`),
    text(rightX, 990, 30, SANS, palette.inkSecondary, `fiber · goal ${formatWhole(data.fiberGoal)} g`),
    data.streak > 0 ? text(WIDTH / 2, 1130, 36, SANS, palette.ink, `${Math.round(data.streak)}-day streak`) : '',
    text(WIDTH / 2, 1270, 30, SANS, palette.inkSecondary, footer),
  ];

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">`,
    ...parts.filter((part) => part !== ''),
    '</svg>',
  ].join('\n');
}

/** The text sent with the image (web) or as the whole share (native). */
export function shareMessage(data: ShareData): string {
  const when =
    data.dateLabel === 'Today' ? 'today' : data.dateLabel === 'Yesterday' ? 'yesterday' : `on ${data.dateLabel}`;
  const streak = data.streak > 0 ? `, ${Math.round(data.streak)}-day streak` : '';
  const url = siteUrl();
  return `${formatWhole(data.protein)} g protein and ${formatWhole(data.calories)} kcal ${when}${streak}. Logged with wiat${url ? `: ${url}` : '.'}`;
}

const CANVAS_WIDTH = WIDTH;
const CANVAS_HEIGHT = HEIGHT;

/** Renders the SVG to a PNG blob through a canvas. Browser only. */
async function svgToPng(svg: string): Promise<Blob> {
  const image = new Image();
  image.decoding = 'async';
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('Could not draw the share card'));
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No 2D canvas');
  context.drawImage(image, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode PNG'))), 'image/png');
  });
}

/** Saves the PNG through a temporary <a download> link. Browser only. */
function downloadPng(blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = FILE_NAME;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Shares the day as a PNG on web (native share sheet where supported, otherwise a download)
 * and as a text message on native. A cancelled share and any failure are silent.
 */
export async function shareDay(data: ShareData): Promise<void> {
  const message = shareMessage(data);
  try {
    if (Platform.OS !== 'web') {
      await Share.share({ message });
      return;
    }

    const blob = await svgToPng(buildShareSvg(data));
    const file = new File([blob], FILE_NAME, { type: 'image/png' });
    const nav = typeof navigator !== 'undefined' ? navigator : undefined;
    if (nav?.share && nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file], text: message });
      return;
    }
    downloadPng(blob);
  } catch (error) {
    if ((error as Error | undefined)?.name !== 'AbortError') {
      console.warn('Share failed', error);
    }
  }
}
