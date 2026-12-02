/** The Today eyebrow: "Good morning, Priya". The name is left out when the profile has none. */
export function greeting(hour: number, name: string): string {
  const period = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const first = name.trim();
  return first ? `${period}, ${first}` : period;
}
