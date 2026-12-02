export const sections = {
  music: { title: 'Music performances', singular: 'Music performance', description: 'Explore the songs, instruments, and artists behind each set.', image: 'music' },
  dance: { title: 'Dance performances', singular: 'Dance performance', description: 'Discover routines, collaborations, and the dancers on stage.', image: 'dance' },
  performers: { title: 'Performer directory', singular: 'Performer', description: 'Follow each artist’s journey across music and dance.', image: 'stage' },
  events: { title: 'Event history', singular: 'Event', description: 'Explore the lineups and performances from every KORUS event.', image: 'events' },
  crews: { title: 'Dance crews', singular: 'Dance crew', description: 'Explore crew lineups, membership histories, and routines.', image: 'dance' },
  songs: { title: 'Song archive', singular: 'Song', description: 'Find the music behind every live set and dance routine.', image: 'music' }
} as const;

export type Section = keyof typeof sections;
export type Department = 'music' | 'dance';
export type Query = Record<string, string | string[] | undefined>;
export type ArchiveRow = { id: string; section: Section; name: string; detail: string | null; date: string | null };
export type Entity = {id: string; name: string};
export type Ranked = {id?: string; name: string; count: number};
export type Stats = {
  performers: number; events: number; performances: number; music: number; dance: number; crews: number; songs: number;
  months: Ranked[]; active_performers: Ranked[]; active_crews: Ranked[]; top_songs: Ranked[]; role_distribution: Ranked[]; event_participation: Ranked[];
};
export type HistoryRow = {
  id: string; title: string; department: Department; event_id: string; event_name: string; date: string | null;
  notes?: string | null;
  crew: Entity | null; songs: Entity[]; participants: (Entity & {roles: string[]; instrument: string | null; crew_label?: string | null})[];
};
export type SearchResult = {id:string; title:string; subtitle:string; href:string; type:string};
export const pageSize = 20;
export function isSection(value: string): value is Section {
  return Object.hasOwn(sections, value);
}
export const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function valueOf(query: Query, key: string) {
  const value = query[key];
  return typeof value === 'string' ? value.trim().slice(0, 120) : '';
}
export function pageOf(query: Query) {
  const value = Number(valueOf(query, 'page'));
  return Number.isSafeInteger(value) && value > 0 ? Math.min(1000000, value) : 1;
}
export function displayDate(date: string | null) {
  if (!date) return '—';
  if (!Number.isFinite(new Date(date).valueOf())) return '—';
  return new Intl.DateTimeFormat('en-GB', {day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date));
}
