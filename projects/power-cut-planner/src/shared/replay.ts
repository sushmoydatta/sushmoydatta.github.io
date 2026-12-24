// Replay arithmetic: what a planned site is doing, and what a plan has cost, at any moment of the cut.
import type { Plan, PlannedSite, Settings, Site } from './types.js';

/** What a plan was calculated with. `sites` and `st` come from the engine's clean(), so extra battery and cover are included. */
export interface Cut { hours: number; st: Settings; sites: Site[] }

/** When battery or basic service stops mattering (a PG arrives or the cut ends), and how long full service on battery lasts. */
export function phases(c: Cut, s: PlannedSite) {
  const until = s.at === null ? c.hours : Math.min(c.hours, s.at);
  return { until, full: s.full - (c.hours - until) };
}
/** What a site is doing at time t: 2 full, 1 basic, 0 dark, 3 on a PG. */
export function stateAt(c: Cut, s: PlannedSite, t: number): 0 | 1 | 2 | 3 {
  if (s.at !== null && t >= s.at) return 3; const { until, full } = phases(c, s);
  return t < full - 1e-6 ? 2 : t < full + s.basic - 1e-6 ? 1 : s.dark > 1e-6 && t >= until - s.dark - 1e-6 ? 0 : s.basic > 0 ? 1 : 2;
}
export function lostBy(c: Cut, p: Plan, t: number): number {
  return p.sites.reduce((a, s) => { const { until, full } = phases(c, s), end = Math.min(t, until), site = c.sites[s.site];
    const basic = Math.min(Math.max(0, end - full), s.basic), dark = Math.max(0, Math.min(s.dark, end - full - s.basic));
    return a + site.customers * (c.st.basicLoss / 100 * basic + (1 - site.cover / 100) * dark); }, 0);
}
export function takaBy(c: Cut, p: Plan, t: number): number {
  if (t <= 0) return 0; const f = c.st.litres * c.st.fuel, ran = (h: number) => p.sites.reduce((a, s) => a + (s.at === null ? 0 : Math.max(0, h - s.at)), 0) * f;
  return p.taka - ran(c.hours) + ran(Math.min(t, c.hours));
}
/** Share of a full battery that is left at time t, from 0 to 1. */
export function batteryLeft(c: Cut, s: PlannedSite, t: number): number {
  const site = c.sites[s.site], { until, full } = phases(c, s), run = Math.min(t, until); if (!site.battery) return 0;
  const used = Math.min(run, full) + Math.min(Math.max(0, run - full), s.basic) * c.st.basicPower / 100;
  return Math.max(0, site.battery * site.charge / 100 - used) / site.battery;
}
