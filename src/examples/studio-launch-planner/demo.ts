import { announcePopupOpen } from '@revolist/revogrid-pro';
import { mountAssignments } from './assignments';
import { bindMovementOrigin } from './movement';
import type { ISODateString } from '@revolist/ui/dates';
import {
  EventSchedulerPlugin,
  type EventSchedulerConfig,
  type EventSchedulerEntityId,
} from '@revolist/scheduler';
import { checkIcon, reopenIcon } from './assets';
import { changePeriod, createCalendar } from './calendar';
import {
  createCardTemplates,
  createTimelineEventPreview,
  measureCardAnchor,
} from './cards';
import {
  createEvents,
  initialDate,
  projectDependencies,
  reviewDate,
  statuses,
  workstreams,
} from './data';
import { timelineLabels, type TimelineLabels } from './labels';
import { teammateOptions } from './team-filter';
import type { TimelineToolbarState } from './toolbar';
import { resetCalendarViewport } from './viewport';

type TimelineEvents = readonly ReturnType<typeof createEvents>[number][];

type Preferences = Omit<TimelineToolbarState, 'range' | 'anchor'>;

export function createProjectTimeline(
  labels = timelineLabels,
  locale = 'en-GB',
) {
  return new ProjectTimeline(labels, locale);
}

class ProjectTimeline {
  readonly columns;
  private currentConfig: EventSchedulerConfig;

  get config() {
    return this.currentConfig;
  }

  get resources() {
    return this.state.sort === 'project' ? workstreams : this.sortedWorkstreams;
  }
  readonly events = createEvents();

  private currentEvents: TimelineEvents = this.events;
  private readonly calendar;
  private readonly customization: EventSchedulerConfig['customization'];
  private readonly editorOptions: EventSchedulerConfig['eventEditorOptions'];
  private readonly eventPreview;
  private readonly sortedWorkstreams;
  private grid?: HTMLRevoGridElement;
  private assign?: ReturnType<typeof mountAssignments>;
  private lifetime?: AbortController;
  private anchor: ISODateString = initialDate;
  private width = 1037;
  private state: Preferences = {
    scale: 'week',
    showDone: true,
    sort: 'project',
    categories: [],
    people: [],
  };

  constructor(
    private readonly labels: TimelineLabels,
    private readonly locale: string,
  ) {
    this.calendar = createCalendar(locale, labels);
    this.eventPreview = createTimelineEventPreview(labels, locale);
    const collator = new Intl.Collator(locale);
    this.sortedWorkstreams = [...workstreams].sort((a, b) =>
      collator.compare(a.name, b.name),
    );
    this.columns = [{ prop: 'name', name: labels.workstream }];
    this.editorOptions = {
      preventInvalidCreate: true,
      fields: [
        {
          key: 'members',
          type: 'multiselect',
          label: labels.teammates,
          placeholder: labels.chooseTeammates,
          removeLabel: labels.removeTeammate,
          options: teammateOptions,
        },
      ],
    };
    this.customization = {
      dependencies: {
        className: 'project-timeline__links',
        measure: measureCardAnchor,
      },
      headers: this.calendar.headers,
      events: createCardTemplates({
        range: this.calendar.eventRange,
        predecessorTitle: (id) => {
          const link = projectDependencies.find(
            (dependency) => dependency.successorEventId === id,
          );
          return this.currentEvents.find(
            (event) => event.id === link?.predecessorEventId,
          )?.title;
        },
        edit: (id) => void this.edit(id),
        openMenu: (anchor) => void this.openMenu(anchor),
        assign: (anchor, id) => void this.assign?.(anchor, id),
        labels,
      }),
    };
    this.currentConfig = this.configuration();
  }

  mountGridEffects = (overlayHost: HTMLElement, grid: HTMLRevoGridElement) => {
    this.destroy();
    this.grid = grid;
    this.lifetime = new AbortController();
    const { signal } = this.lifetime;
    grid.tooltip = this.eventPreview.tooltip;
    grid.addEventListener(
      'aftergridinit',
      () => void this.eventPreview.connect(grid),
      {
        once: true,
        signal,
      },
    );
    if (typeof grid.getPlugins === 'function') {
      void this.eventPreview.connect(grid);
    }
    this.assign = mountAssignments(
      overlayHost,
      () => this.scheduler(),
      this.labels,
      signal,
      this.announcePopup,
    );
    bindMovementOrigin(grid, signal);
    this.observeGrid(grid, signal);
    return this.destroy;
  };

  goTo = (date: ISODateString | undefined) => {
    if (date) {
      this.anchor = date;
      this.publish(true);
    }
    return this.toolbarState();
  };

  step = (direction: -1 | 1) =>
    this.goTo(changePeriod(this.anchor, this.state.scale, direction));

  setToolbar = (patch: Partial<Preferences>) => {
    this.setPreferences(patch);
    return this.toolbarState();
  };

  private announcePopup = () => {
    if (this.grid) announcePopupOpen(this.grid, this);
  };

  private destroy = () => {
    this.eventPreview.destroy();
    this.lifetime?.abort();
    this.lifetime = undefined;
    this.assign = undefined;
    this.grid = undefined;
  };

  private configuration(): EventSchedulerConfig {
    const { scale, people, showDone, categories } = this.state;
    return {
      ...this.calendar.config(this.anchor, scale, this.width),
      view: 'resourceTimeline',
      dependencies: projectDependencies,
      locale: this.locale,
      timeZone: 'UTC',
      timeRange: { start: '00:00', end: '24:00' },
      rowSize: 102,
      // An uncommitted editor draft must not compress existing cards into lanes.
      eventLayout: 'overlap',
      resourcePanel: { initialCollapsedPane: 'table', collapse: false },
      conflicts: {
        policy: 'prevent',
        messages: { overlap: this.labels.overlap },
      },
      allowCreate: true,
      allowMove: true,
      allowResize: true,
      allowMultiResourceAssignment: false,
      todayHighlight: false,
      currentTimeMarker: { dateTime: `${reviewDate}T12:00:00.000Z` },
      currentTimeUpdateInterval: 0,
      currentTimeLabelFormatter: () => this.labels.review,
      createEventDraft: ({ startDateTime, endDateTime, resourceId }) => ({
        id: crypto.randomUUID(),
        title: this.labels.newEvent,
        startDateTime,
        endDateTime,
        resourceId,
        status: 'planned',
        category: categories[0],
        metadata: { members: [...people] },
      }),
      beforeEventCreate: ({ event }) =>
        event?.status ? undefined : this.labels.statusRequired,
      beforeEventUpdate: ({ changes }) => {
        if ('status' in changes && !changes.status) {
          return this.labels.statusRequired;
        }
      },
      labels: { resourceField: this.labels.workstream },
      eventEditor: this.announcePopup,
      eventEditorOptions: this.editorOptions,
      eventEditorStatusOptions: statuses.map((value) => ({
        value,
        label: this.labels.status[value],
      })),
      onEventUpdate: this.trackEvents,
      onEventDelete: this.trackEvents,
      contextMenu: this.contextMenu(),
      filters: {
        eventMetadata: people.length ? { members: people } : undefined,
        eventStatuses: showDone ? undefined : ['planned', 'active'],
        eventCategories: categories.length ? categories : undefined,
      },
      customization: this.customization,
    };
  }

  private trackEvents = ({ events }: { events: TimelineEvents }) => {
    this.currentEvents = events;
  };

  private contextMenu(): EventSchedulerConfig['contextMenu'] {
    return {
      includeHostItems: false,
      hiddenItems: {
        confirm: true,
        zoom: true,
        dateRange: true,
        showToday: true,
      },
      items: ({ segment }) => {
        if (!segment) {
          return [];
        }
        const event = segment.event;
        const done = event.status === 'done';
        return [
          {
            id: 'completion',
            label: done ? this.labels.reopen : this.labels.markDone,
            icon: done ? reopenIcon : checkIcon,
            disabled: !!event.locked || !!event.readonly,
            action: async () =>
              (await this.scheduler())?.editEvent(event.id, {
                status: done ? 'planned' : 'done',
              }),
          },
        ];
      },
    };
  }

  private observeGrid(grid: HTMLRevoGridElement, signal: AbortSignal) {
    const resize = new ResizeObserver(([entry]) => {
      const current = Math.round(entry.contentRect.width);
      if (current > 0 && current !== this.width) {
        this.width = current;
        this.publish(this.state.scale === 'month');
      }
    });
    resize.observe(grid);
    signal.addEventListener('abort', () => resize.disconnect(), { once: true });
  }

  toolbarState(): TimelineToolbarState {
    return {
      ...this.state,
      anchor: this.anchor,
      range: this.calendar.rangeLabel(this.anchor, this.state.scale),
    };
  }

  private setPreferences(patch: Partial<Preferences>) {
    const { sort: previousSort, scale: previousScale } = this.state;
    this.state = { ...this.state, ...patch };
    if (this.grid && this.state.sort !== previousSort) {
      this.grid.eventSchedulerResources = this.resources;
      return;
    }
    this.publish(this.state.scale !== previousScale);
  }

  private resetViewportAfterColumns(grid: HTMLRevoGridElement) {
    const { anchor, width } = this;
    const { scale } = this.state;
    resetCalendarViewport(grid, {
      anchor,
      scale,
      width,
      signal: this.lifetime?.signal,
      isCurrent: () =>
        this.grid === grid &&
        this.anchor === anchor &&
        this.state.scale === scale &&
        (scale !== 'month' || this.width === width),
    });
  }

  private async scheduler() {
    const grid = this.grid;
    const plugins = await grid?.getPlugins();
    if (grid === this.grid) {
      return plugins?.find(
        (plugin) => plugin instanceof EventSchedulerPlugin,
      ) as EventSchedulerPlugin | undefined;
    }
  }

  private async edit(id: EventSchedulerEntityId) {
    (await this.scheduler())?.showEventEditor(id);
  }

  private async openMenu(anchor: HTMLButtonElement) {
    await (await this.scheduler())?.showEventContextMenu(anchor);
  }

  private publish(resetViewport = false) {
    this.currentConfig = this.configuration();
    const grid = this.grid;
    if (!grid) {
      return;
    }
    if (resetViewport) {
      this.resetViewportAfterColumns(grid);
    }
    grid.eventScheduler = this.config;
  }
}
