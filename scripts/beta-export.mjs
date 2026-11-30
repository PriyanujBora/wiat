// Exports beta feedback and the native-app waitlist from D1 as CSV files in exports/.
//
//   npm run beta:export            the deployed database
//   npm run beta:export -- --local the local one that `npm run api:dev` uses
//
// exports/ is git-ignored: the waitlist holds people's emails.

import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const where = process.argv.includes('--local') ? '--local' : '--remote';
const wrangler = join('node_modules', 'wrangler', 'bin', 'wrangler.js');
const outDir = 'exports';
const stamp = new Date().toISOString().slice(0, 10);

function query(sql) {
  const run = spawnSync(process.execPath, [wrangler, 'd1', 'execute', 'wiat', where, '--json', '--command', sql], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (run.status !== 0) {
    console.error(run.stderr || run.stdout);
    process.exit(run.status ?? 1);
  }
  return JSON.parse(run.stdout)[0]?.results ?? [];
}

function csvCell(value) {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function writeCsv(name, header, rows) {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(','));
  const path = join(outDir, `${name}-${stamp}.csv`);
  writeFileSync(path, `${lines.join('\n')}\n`, 'utf8');
  console.log(`${path}: ${rows.length} rows`);
}

/** "Roti (2 rotis, 1x) 240 kcal; Dal (1 katori, 1x) 150 kcal" */
function describeItems(items) {
  return items
    .map((item) => `${item.name} (${item.portion}, ${item.servings}x) ${Math.round(item.nutrients.calories * item.servings)} kcal`)
    .join('; ');
}

mkdirSync(outDir, { recursive: true });

const feedback = query(
  'SELECT created_at, reason, note, meal, entry_id, device FROM feedback ORDER BY created_at',
).map((row) => {
  const meal = JSON.parse(row.meal);
  const kcal = meal.items.reduce((sum, item) => sum + item.nutrients.calories * item.servings, 0);
  return [
    row.created_at,
    row.reason,
    row.note,
    meal.title,
    meal.source,
    meal.text,
    describeItems(meal.items),
    Math.round(kcal),
    row.entry_id,
    row.device,
  ];
});
writeCsv(
  'feedback',
  ['created_at', 'reason', 'note', 'meal_title', 'source', 'typed_text', 'items', 'total_kcal', 'entry_id', 'device'],
  feedback,
);

const waitlist = query('SELECT email, platform, created_at FROM waitlist ORDER BY created_at').map((row) => [
  row.email,
  row.platform,
  row.created_at,
]);
writeCsv('waitlist', ['email', 'platform', 'created_at'], waitlist);
