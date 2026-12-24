export type Lock = 'auto' | 'send' | 'skip';
export type Settings = Record<string, number>;
export interface Site { id: string; customers: number; battery: number; charge: number; cover: number; cuts: number; lat: number; lon: number; down: boolean; fixed: boolean; basicOk: boolean; lock: Lock }
export interface LogRow { date: string; site: string; cut: number; battery: number; pgHours: number; litres: number; km: number }
export interface Request { settings: Settings; sites: Site[]; log: LogRow[]; only?: 'whatif' | 'test' | 'yours' }
export interface SiteResult { full: number; basic: number; dark: number; switchAt: number; lost: number }
export interface PlannedSite extends SiteResult { site: number; at: number | null; lostAlone: number; darkNothing: number }
export interface Route { vehicle: number; km: number; taka: number; stops: { site: number; at: number }[] }
export interface Plan { lost: number; saved: number; taka: number; km: number; litres: number; pgs: number; wasted: number; routes: Route[]; sites: PlannedSite[] }
export type FixKind = 'pg' | 'battery' | 'generator';
export interface Fix { site: number; gap: number; pgYear: number; cost: Record<FixKind, number>; best: FixKind; price: number; saving: number; payback: number | null }
export interface ReviewRow { cost: number; expected: number; avoidable: boolean; check: boolean; extra: number }
export interface Review { rows: ReviewRow[]; trips: number; taka: number; avoidable: number; avoidableTaka: number; check: number; checkTaka: number }
export interface Main { hours: number; plans: { nothing: Plan; busiest: Plan; tool: Plan; yours?: Plan }; fixes: Fix[]; review: Review }
export interface WhatIf { plan: Plan; curve: { pgs: number; used: number; lost: number; taka: number }[] }
export type Rule4 = 'habit' | 'busiest' | 'shortest' | 'planner';
export interface Test { hours: number[]; rules: Record<Rule4, { lost: number[]; total: number; taka: number; pgs: number }> }
