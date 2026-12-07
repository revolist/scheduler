import type {
  EventSchedulerEventEntity,
  EventSchedulerResourceEntity,
} from '@revolist/scheduler';

export const initialDate = '2026-12-07';
export const reviewDate = '2026-12-10';

export const projectDependencies = [
  { predecessorEventId: 'motion', successorEventId: 'website', exit: 'end' },
  {
    predecessorEventId: 'styleguide',
    successorEventId: 'reel',
    exit: 'bottom',
  },
] as const;

export const team = [
  { id: 'maya', name: 'Maya Chen', role: 'Creative director' },
  { id: 'noah', name: 'Noah Silva', role: 'Product designer' },
  { id: 'ellis', name: 'Ellis Ward', role: 'Motion designer' },
  { id: 'kai', name: 'Kai Moreno', role: 'Developer' },
] as const;

export function teammateKey(id: string) {
  return `teammate[${id}]`;
}

export function assignedTeam(event: EventSchedulerEventEntity) {
  const members = event.metadata?.members;
  return team.filter(
    ({ id }) => Array.isArray(members) && members.includes(teammateKey(id)),
  );
}

export const workstreams: EventSchedulerResourceEntity[] = [
  { id: 'identity', name: 'Brand identity' },
  { id: 'web', name: 'Website' },
  { id: 'systems', name: 'Design system' },
  { id: 'launch', name: 'Go to market' },
  { id: 'studio', name: 'Studio' },
];

export const categories = ['Brand', 'Web', 'Systems', 'Launch'] as const;
export const statuses = ['planned', 'active', 'done'] as const;

type ProjectEvent = {
  id: string;
  resourceId: string;
  title: string;
  detail: string;
  dates: [string, string];
  category: (typeof categories)[number];
  team: (typeof team)[number]['id'][];
  status: (typeof statuses)[number];
  color: string;
};

export function createEvents(): EventSchedulerEventEntity[] {
  return projectEvents.map(({ dates, detail, team: members, ...event }) => ({
    ...event,
    startDateTime: `${dates[0]}T00:00:00.000Z`,
    endDateTime: `${dates[1]}T00:00:00.000Z`,
    metadata: {
      detail,
      members: members.map(teammateKey),
    },
  }));
}

const projectEvents: ProjectEvent[] = [
  {
    id: 'motion',
    resourceId: 'identity',
    title: 'Animated wordmark',
    detail: 'Brand motion',
    dates: ['2026-12-09', '2026-12-16'],
    category: 'Brand',
    team: ['ellis', 'kai'],
    status: 'active',
    color: '#6660db',
  },
  {
    id: 'case-studies',
    resourceId: 'identity',
    title: 'Case studies',
    detail: 'Studio portfolio',
    dates: ['2026-12-22', '2026-12-26'],
    category: 'Web',
    team: ['maya', 'kai'],
    status: 'planned',
    color: '#ef873d',
  },
  {
    id: 'contact',
    resourceId: 'web',
    title: 'Contact page',
    detail: 'Website foundations',
    dates: ['2026-12-07', '2026-12-10'],
    category: 'Web',
    team: ['ellis', 'kai'],
    status: 'done',
    color: '#ed8e78',
  },
  {
    id: 'website',
    resourceId: 'web',
    title: 'New studio website',
    detail: 'Homepage redesign',
    dates: ['2026-12-15', '2026-12-23'],
    category: 'Web',
    team: ['maya', 'noah', 'ellis'],
    status: 'active',
    color: '#5e74dc',
  },
  {
    id: 'styleguide',
    resourceId: 'systems',
    title: 'Interface style guide',
    detail: 'Design system',
    dates: ['2026-12-09', '2026-12-17'],
    category: 'Systems',
    team: ['noah', 'ellis', 'kai'],
    status: 'active',
    color: '#26b76d',
  },
  {
    id: 'pricing',
    resourceId: 'launch',
    title: 'Studio pricing',
    detail: 'Launch planning',
    dates: ['2026-12-07', '2026-12-12'],
    category: 'Launch',
    team: ['maya', 'noah', 'ellis'],
    status: 'done',
    color: '#eea568',
  },
  {
    id: 'sales',
    resourceId: 'launch',
    title: 'Sales deck · first draft',
    detail: 'Launch materials',
    dates: ['2026-12-15', '2026-12-23'],
    category: 'Launch',
    team: ['noah', 'ellis', 'kai'],
    status: 'planned',
    color: '#7362dd',
  },
  {
    id: 'guidelines',
    resourceId: 'studio',
    title: 'Brand guidelines',
    detail: 'Visual identity',
    dates: ['2026-12-07', '2026-12-11'],
    category: 'Brand',
    team: ['maya', 'noah'],
    status: 'done',
    color: '#cf71b6',
  },
  {
    id: 'reel',
    resourceId: 'studio',
    title: 'Demo reel',
    detail: 'Motion and storytelling',
    dates: ['2026-12-16', '2026-12-26'],
    category: 'Brand',
    team: ['ellis', 'kai'],
    status: 'planned',
    color: '#ed5b83',
  },
];
