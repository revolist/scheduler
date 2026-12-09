import { h } from 'preact';
import type {
  EventSchedulerEntityId,
  EventSchedulerEventEntity,
  EventSchedulerPlugin,
} from '@revolist/scheduler';
import { renderControl } from '@revolist/ui/control-presentation';
import { MultiSelect, Popover } from '@revolist/ui/preact';
import { renderPreactInto, useState } from '@revolist/ui/preact-mount';
import { assignedTeam, teammateKey } from './data';
import type { TimelineLabels } from './labels';
import { teammateLabel, teammateOptions } from './team-filter';

export function mountAssignments(
  host: HTMLElement,
  getScheduler: () => Promise<EventSchedulerPlugin | undefined>,
  labels: TimelineLabels,
  signal: AbortSignal,
  onOpen: () => void,
) {
  let latest: symbol | undefined;
  let active:
    | { anchor: HTMLButtonElement; close: ReturnType<typeof showAssignments> }
    | undefined;
  signal.addEventListener('abort', () => active?.close(), { once: true });

  return async (anchor: HTMLButtonElement, eventId: EventSchedulerEntityId) => {
    const request = Symbol();
    latest = request;
    if (active) {
      const toggled = active.anchor === anchor;
      active.close(toggled);
      if (toggled) {
        return;
      }
    }
    const scheduler = await getScheduler();
    if (
      !scheduler ||
      latest !== request ||
      signal.aborted ||
      !anchor.isConnected
    ) {
      return;
    }
    onOpen();
    const close = showAssignments({
      host,
      anchor,
      scheduler,
      labels,
      eventId,
      onClose: () => {
        active = undefined;
      },
    });
    active = { anchor, close };
  };
}

type AssignmentPopoverOptions = {
  host: HTMLElement;
  anchor: HTMLButtonElement;
  scheduler: EventSchedulerPlugin;
  labels: TimelineLabels;
  eventId: EventSchedulerEntityId;
  onClose: () => void;
};

function showAssignments({
  host,
  anchor,
  scheduler,
  labels,
  eventId,
  onClose,
}: AssignmentPopoverOptions) {
  const event = scheduler
    .getProjection()
    ?.events.find(
      (event) => event.id === eventId && !event.locked && !event.readonly,
    );
  const root = host.ownerDocument.createElement('div');
  host.append(root);
  function close(restoreFocus = false) {
    renderPreactInto(root, null);
    root.remove();
    if (restoreFocus && anchor.isConnected) {
      anchor.focus({ preventScroll: true });
    }
    anchor.setAttribute('aria-expanded', 'false');
    onClose();
  }

  anchor.setAttribute('aria-expanded', 'true');
  renderPreactInto(
    root,
    h(
      Popover,
      {
        open: true,
        anchor,
        appendTo: root,
        className: 'project-timeline__assignments',
        label: labels.assignTeam,
        onClose: () => close(),
      },
      h(AssignmentForm, {
        event,
        labels,
        close: () => close(true),
        save: (event, members) =>
          scheduler.editEvent(event.id, {
            metadata: { ...event.metadata, members },
          }),
      }),
    ),
  );
  const input = root.querySelector<HTMLElement>('[role="combobox"]');
  (input ?? root.querySelector('button'))?.focus({ preventScroll: true });
  return close;
}

type AssignmentFormProps = {
  event?: EventSchedulerEventEntity;
  labels: TimelineLabels;
  close: () => void;
  save: (event: EventSchedulerEventEntity, members: string[]) => void;
};

function AssignmentForm({ event, labels, close, save }: AssignmentFormProps) {
  const [members, setMembers] = useState(() => memberValues(event));
  const [message, setMessage] = useState('');
  function submit(e: SubmitEvent) {
    e.preventDefault();
    if (!event) {
      return;
    }
    try {
      save(event, members);
      close();
    } catch (error) {
      setMessage(String(error));
    }
  }
  return h('form', { onSubmit: submit }, [
    h('h2', {}, labels.assignTeam),
    event ? null : h('p', {}, labels.noEditableEvents),
    event ? teammatePicker(members, setMembers, labels) : null,
    h('span', { role: 'status' }, message),
    h('footer', {}, [
      renderControl(h, 'button', { onClick: close }, labels.cancel),
      event
        ? renderControl(
            h,
            'button',
            { type: 'submit', class: 'rv-btn-primary' },
            labels.save,
          )
        : null,
    ]),
  ]);
}

function teammatePicker(
  members: string[],
  onChange: (value: string[]) => void,
  labels: TimelineLabels,
) {
  return h('div', { class: 'project-timeline__assignment-field' }, [
    h('span', {}, labels.team),
    h(MultiSelect<string>, {
      source: teammateOptions,
      value: members,
      placeholder: labels.chooseTeammates,
      config: {
        ariaLabel: labels.team,
        removeLabel: labels.removeTeammate,
        nativeTabNavigation: true,
        topLayer: true,
      },
      renderValue: (_, option) => teammateLabel(option.label, option.avatarUrl),
      renderOption: (_, option) =>
        teammateLabel(option.label, option.avatarUrl),
      onChange: (value) => onChange(Array.isArray(value) ? value : [value]),
    }),
  ]);
}

function memberValues(event: EventSchedulerEventEntity | undefined) {
  return event ? assignedTeam(event).map(({ id }) => teammateKey(id)) : [];
}
