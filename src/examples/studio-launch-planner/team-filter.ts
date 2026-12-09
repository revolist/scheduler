import { h } from 'preact';
import { createControl } from '@revolist/ui/control-presentation';
import { MultiSelect } from '@revolist/ui/preact';
import { TooltipController } from '@revolist/ui/surfaces';
import { renderPreactInto } from '@revolist/ui/preact-mount';
import { iconMask, portraits } from './assets';
import { team, teammateKey } from './data';
import type { TimelineLabels } from './labels';

export const teammateOptions = team.map(({ id, name }) => ({
  value: teammateKey(id),
  label: name,
  avatarUrl: portraits[id],
}));

export function teammateLabel(name: string, portrait: string) {
  return h('span', { class: 'project-timeline__assigned-person' }, [
    h('img', { src: portrait, alt: '' }),
    h('span', {}, name),
  ]);
}

export function mountTeamFilter(
  doc: Document,
  labels: TimelineLabels,
  set: (people: string[]) => void,
) {
  const root = doc.createElement('div');
  root.className = 'project-timeline__team';
  root.setAttribute('role', 'group');
  root.setAttribute('aria-label', labels.team);
  let selected: string[] = [];

  const buttons = teammateOptions.map(({ value, label, avatarUrl }) => {
    const name = labels.filterPerson(label);
    const button = createControl(doc, 'button', {
      class: 'project-timeline__control project-timeline__member',
      unstyled: true,
      'aria-label': name,
      onClick: () =>
        set(
          selected.includes(value)
            ? selected.filter((id) => id !== value)
            : [...selected, value],
        ),
    });
    const image = doc.createElement('img');
    image.className = 'project-timeline__portrait';
    image.src = avatarUrl;
    image.alt = '';
    button.append(image);
    return button;
  });
  const picker = doc.createElement('div');
  root.append(...buttons, picker);
  const disposeTooltips = bindTeamTooltips(root);

  return {
    root,
    update(people: string[]) {
      selected = people;
      buttons.forEach((button, index) => {
        const pressed = people.includes(teammateOptions[index].value);
        button.setAttribute('aria-pressed', String(pressed));
      });
      renderPreactInto(picker, renderFilter(labels, people, set));
    },
    destroy() {
      disposeTooltips();
      renderPreactInto(picker, null);
    },
  };
}

function renderFilter(
  labels: TimelineLabels,
  people: string[],
  set: (people: string[]) => void,
) {
  return h(MultiSelect<string>, {
    className: 'project-timeline__team-picker',
    source: teammateOptions,
    value: people,
    config: {
      ariaLabel: labels.filterTeam,
      nativeTabNavigation: true,
      topLayer: true,
    },
    renderSelectedValue: () =>
      h('span', {
        class: 'project-timeline-icon',
        style: { '--icon': iconMask('plus') },
        'aria-hidden': 'true',
      }),
    renderOption: (_, option) => teammateLabel(option.label, option.avatarUrl),
    onChange: (value) => set(Array.isArray(value) ? value : [value]),
  });
}

export function bindTeamTooltips(host: HTMLElement) {
  return new TooltipController().bind(host, '', {
    filter:
      '.project-timeline__member, .project-timeline__team-picker .dropdown-trigger',
    renderContent: ({ target }) => target.getAttribute('aria-label') ?? '',
    delay: 350,
    side: 'bottom',
  });
}
