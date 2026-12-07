import { createSchedulerEventTooltip } from '@revolist/scheduler';
import type {
  EventSchedulerEventCustomizationConfig,
  EventSchedulerEntityId,
  EventSchedulerEventSectionContext,
  EventSchedulerTemplateH,
} from '@revolist/scheduler';
import { renderControl } from '@revolist/ui/control-presentation';
import { iconMask, portraits } from './assets';
import { assignedTeam, statuses } from './data';
import type { TimelineLabels } from './labels';

type CardEvent = EventSchedulerEventSectionContext['event'];

type CardActions = {
  range: (event: CardEvent) => string;
  predecessorTitle: (id: string) => string | undefined;
  edit: (id: EventSchedulerEntityId) => void;
  openMenu: (anchor: HTMLButtonElement) => void;
  assign: (anchor: HTMLButtonElement, id: EventSchedulerEntityId) => void;
  labels: TimelineLabels;
};

export function createTimelineEventPreview(
  labels: TimelineLabels,
  locale: string,
) {
  return createSchedulerEventTooltip({
    locale,
    timeZone: 'UTC',
    labels: {
      start: labels.start,
      end: labels.end,
      people: labels.teammates,
    },
    description: (event) =>
      event.notes ||
      (typeof event.metadata?.detail === 'string'
        ? event.metadata.detail
        : undefined),
    resolvePeople: (event) =>
      assignedTeam(event).map(({ id, name }) => ({
        name,
        avatarUrl: portraits[id],
      })),
    details: (event) => {
      const status = statuses.find((value) => value === event.status);
      return status ? [labels.status[status]] : [];
    },
  });
}

export function createCardTemplates(
  options: CardActions,
): EventSchedulerEventCustomizationConfig {
  const { edit, labels } = options;
  const statusLabel = (status: CardEvent['status']) => {
    const knownStatus = statuses.find((value) => value === status);
    return knownStatus && labels.status[knownStatus];
  };
  return {
    className: ({ event }) => cardClassName(event.color),
    badgeTray: () => null,
    tooltip: ({ event }) => {
      const names = assignedTeam(event)
        .map(({ name }) => name)
        .join(', ');
      return [
        event.title,
        options.range(event),
        statusLabel(event.status),
        names,
      ]
        .filter(Boolean)
        .join(' · ');
    },
    ariaLabel: ({ event }) => {
      const title = labels.editEvent(event.title ?? '');
      const predecessor = options.predecessorTitle(String(event.id));
      const dependency = predecessor && labels.follows(predecessor);
      return [title, statusLabel(event.status), dependency]
        .filter(Boolean)
        .join('. ');
    },
    properties: ({ event }) => ({
      onKeyDown: (key: KeyboardEvent) => {
        if (key.key !== 'Enter' && key.key !== ' ') {
          return;
        }
        key.preventDefault();
        key.stopPropagation();
        edit(event.id);
      },
    }),
    content: (h, { event }) => renderCard(h, event),
    actions: (h, { event, isLocked, isReadonly }) =>
      h('span', { class: 'project-timeline-card__actions' }, [
        isLocked || isReadonly ? null : renderAssignButton(h, event, options),
        renderMenuButton(h, event, options),
      ]),
  };
}

function cardClassName(color: string | undefined) {
  const base = 'project-timeline-card';
  const hex = color?.trim().match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1];
  if (!hex) {
    return base;
  }
  const full =
    hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex;
  const [red, green, blue] = [0, 2, 4].map((start) =>
    Number.parseInt(full.slice(start, start + 2), 16),
  );
  if (blue - Math.max(red, green) >= 24) {
    return `${base} project-timeline-card--blue`;
  }
  const greenOverBlue = green - blue;
  if (
    red >= green &&
    greenOverBlue >= 35 &&
    greenOverBlue >= (red - blue) / 3
  ) {
    return `${base} project-timeline-card--orange`;
  }
  return base;
}

export function measureCardAnchor(button: HTMLElement) {
  const card = button.querySelector('.project-timeline-card__layout');
  if (!card) {
    return;
  }
  const view = card.ownerDocument.defaultView;
  if (!view) {
    return;
  }
  return {
    box: card.getBoundingClientRect(),
    color: view.getComputedStyle(card, '::before').backgroundColor,
  };
}

function renderAssignButton(
  h: EventSchedulerTemplateH,
  event: CardEvent,
  { assign, labels }: CardActions,
) {
  const label = event.title
    ? labels.assignEventTeam(event.title)
    : labels.assignTeam;
  const stop = (interaction: Event) => interaction.stopPropagation();
  return renderControl(
    h,
    'button',
    {
      class: 'project-timeline__add project-timeline-card__assign',
      title: label,
      'aria-label': label,
      'aria-haspopup': 'dialog',
      'aria-expanded': 'false',
      onPointerDown: stop,
      onMouseDown: stop,
      onDblClick: stop,
      onKeyDown: stop,
      onClick: (click: MouseEvent) => {
        stop(click);
        assign(click.currentTarget as HTMLButtonElement, event.id);
      },
    },
    h('span', {
      class: 'project-timeline-icon',
      style: { '--icon': iconMask('plus') },
      'aria-hidden': 'true',
    }),
  );
}

function renderMenuButton(
  h: EventSchedulerTemplateH,
  event: CardEvent,
  { labels, openMenu }: CardActions,
) {
  const label = labels.eventActions(event.title ?? '');
  return renderControl(
    h,
    'button',
    {
      class: 'project-timeline__control project-timeline-card__more',
      unstyled: true,
      title: label,
      'aria-label': label,
      'aria-haspopup': 'menu',
      onKeyDown: (key: KeyboardEvent) => {
        if (key.key === 'Enter' || key.key === ' ') {
          key.stopPropagation();
        }
      },
      onClick: (click: MouseEvent) => {
        click.stopPropagation();
        const anchor = click.currentTarget as HTMLButtonElement;
        anchor.focus({ preventScroll: true });
        openMenu(anchor);
      },
    },
    h('span', {
      class: 'project-timeline-icon',
      style: { '--icon': iconMask('more') },
      'aria-hidden': 'true',
    }),
  );
}

function renderCard(h: EventSchedulerTemplateH, event: CardEvent) {
  return h('span', { class: 'project-timeline-card__layout' }, [
    renderCardCopy(h, event),
    h(
      'span',
      { class: 'project-timeline__people', 'aria-hidden': 'true' },
      assignedTeam(event).map(({ id, name }) =>
        h('img', { src: portraits[id], alt: '', title: name }),
      ),
    ),
  ]);
}

function renderCardCopy(h: EventSchedulerTemplateH, event: CardEvent) {
  const detail = event.metadata?.detail ?? event.category;
  const done = event.status === 'done';
  return h('span', { class: 'project-timeline-card__copy' }, [
    h('span', { class: 'project-timeline-card__heading' }, [
      done
        ? h('span', {
            class: 'project-timeline-icon project-timeline-card__done',
            'aria-hidden': 'true',
            style: { '--icon': iconMask('check') },
          })
        : null,
      h('strong', { class: 'project-timeline-card__title' }, event.title),
      h(
        'span',
        { class: 'project-timeline-card__initials', 'aria-hidden': 'true' },
        taskInitials(event.title ?? ''),
      ),
    ]),
    detail
      ? h('span', { class: 'project-timeline-card__detail' }, [
          h('span', {
            class: 'project-timeline-card__branch',
            'aria-hidden': 'true',
          }),
          h('span', {}, String(detail)),
        ])
      : null,
  ]);
}

function taskInitials(title: string) {
  const words = title.match(/[\p{L}\p{N}]+/gu) ?? [];
  const initials = words.slice(0, 2).map((word) => Array.from(word)[0]);
  return (initials.join('') || Array.from(title.trim())[0] || '').toUpperCase();
}
