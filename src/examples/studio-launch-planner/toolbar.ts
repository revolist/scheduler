import { h, render } from 'preact';
import type { ISODateString } from '@revolist/ui/dates';
import {
  createControl,
  renderControl,
} from '@revolist/ui/control-presentation';
import { DatePicker, Dropdown, MultiSelect } from '@revolist/ui/preact';
import { renderPreactInto } from '@revolist/ui/preact-mount';
import { SegmentedSwitch } from '@revolist/ui/segmented-switch/index';
import { iconMask } from './assets';
import { scales, type TimelineScale } from './calendar';
import { categories } from './data';
import type { TimelineLabels } from './labels';
import { mountTeamFilter } from './team-filter';

export type TimelineToolbarState = {
  scale: TimelineScale;
  anchor: ISODateString;
  range: string;
  showDone: boolean;
  sort: 'project' | 'workstream';
  categories: string[];
  people: string[];
};

export type ToolbarActions = {
  set: (patch: Partial<TimelineToolbarState>) => void;
  step: (direction: -1 | 1) => void;
  goTo: (date: ISODateString) => void;
};

export function mountTimelineToolbar(
  host: HTMLElement,
  labels: TimelineLabels,
  locale: string,
  actions: ToolbarActions,
) {
  const doc = host.ownerDocument;
  const people = mountTeamFilter(doc, labels, (people) =>
    actions.set({ people }),
  );
  const filters = mountToolbarActions(
    doc,
    labels,
    locale,
    actions,
    people.root,
  );
  host.replaceChildren(filters.root);

  return {
    update(state: TimelineToolbarState) {
      filters.update(state);
      people.update(state.people);
    },
    destroy() {
      filters.destroy();
      people.destroy();
      host.replaceChildren();
    },
  };
}

function mountToolbarActions(
  doc: Document,
  labels: TimelineLabels,
  locale: string,
  actions: ToolbarActions,
  people: HTMLElement,
) {
  const root = element(doc, 'div', 'project-timeline__toolbar');
  const navigation = mountNavigation(doc, labels, locale, actions);
  const controls = element(doc, 'div', 'project-timeline__controls');
  const done = toggleButton(doc, labels.showDone, () =>
    actions.set({ showDone: done.getAttribute('aria-checked') !== 'true' }),
  );
  done.classList.add('project-timeline__done');
  done.setAttribute('role', 'switch');
  done.append(element(doc, 'span', 'project-timeline__switch'));
  const choices = mountSortAndFilter(doc, labels, actions.set);
  controls.append(done, ...choices.elements, people);
  root.append(navigation.root, controls);

  return {
    root,
    destroy() {
      navigation.destroy();
      choices.destroy();
    },
    update(state: TimelineToolbarState) {
      navigation.update(state);
      done.setAttribute('aria-checked', String(state.showDone));
      choices.update(state);
    },
  };
}

function mountSortAndFilter(
  doc: Document,
  labels: TimelineLabels,
  set: ToolbarActions['set'],
) {
  const sort = doc.createElement('div');
  const filter = doc.createElement('div');
  const options = timelineToolbarOptions(labels);
  return {
    elements: [sort, filter],
    destroy() {
      renderPreactInto(sort, null);
      renderPreactInto(filter, null);
    },
    update(state: TimelineToolbarState) {
      renderPreactInto(
        sort,
        h(Dropdown<TimelineToolbarState['sort']>, {
          source: options.sorts,
          value: state.sort,
          config: options.sortConfig,
          onChange: (value) => {
            if (!Array.isArray(value)) {
              set({ sort: value });
            }
          },
        }),
      );
      renderPreactInto(
        filter,
        h(MultiSelect<string>, {
          className: 'project-timeline__category-picker',
          style: { '--icon': iconMask('filter') },
          source: options.categories,
          value: state.categories,
          placeholder: labels.filter,
          config: options.categoryConfig,
          onChange: (value) =>
            set({ categories: Array.isArray(value) ? value : [value] }),
        }),
      );
    },
  };
}

function mountNavigation(
  doc: Document,
  labels: TimelineLabels,
  locale: string,
  actions: ToolbarActions,
) {
  const navigation = element(doc, 'div', 'project-timeline__navigation');
  const views = doc.createElement('div');
  const options = scales.map((value) => ({ value, label: labels[value] }));

  const dates = element(doc, 'div', 'project-timeline__dates rv-btn-group');
  const picker = doc.createElement('div');
  dates.append(
    periodArrow(doc, labels.previous, 'previous', () => actions.step(-1)),
    picker,
    periodArrow(doc, labels.next, 'next', () => actions.step(1)),
  );
  navigation.append(views, dates);

  return {
    root: navigation,
    destroy() {
      render(null, views);
      renderPreactInto(picker, null);
    },
    update({ scale, range, anchor }: TimelineToolbarState) {
      render(
        h(SegmentedSwitch<TimelineScale>, {
          value: scale,
          options,
          ariaLabel: labels.scale,
          onChange: (scale) => actions.set({ scale }),
        }),
        views,
      );
      renderPreactInto(
        picker,
        h(DatePicker, {
          locale,
          value: anchor,
          dateInput: false,
          label: labels.chooseDate,
          openLabel: `${range}, ${labels.chooseDate}`,
          onChange: (date) => {
            if (date) {
              actions.goTo(date);
            }
          },
          renderTrigger: (props) => renderTimelineDateTrigger(range, props),
        }),
      );
    },
  };
}

function periodArrow(
  doc: Document,
  label: string,
  symbol: 'previous' | 'next',
  action: () => void,
) {
  const arrow = createControl(doc, 'button', {
    class: 'rv-btn-ghost',
    'aria-label': label,
    onClick: action,
  });
  arrow.append(icon(doc, symbol));
  return arrow;
}

function toggleButton(doc: Document, label: string, action: () => void) {
  const result = createControl(doc, 'button', {
    class: 'project-timeline__control',
    unstyled: true,
    onClick: action,
  });
  result.textContent = label;
  return result;
}

function icon(doc: Document, symbol: Parameters<typeof iconMask>[0]) {
  const result = element(doc, 'span', 'project-timeline-icon');
  result.setAttribute('aria-hidden', 'true');
  result.style.setProperty('--icon', iconMask(symbol));
  return result;
}

function element<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  name: K,
  className: string,
): HTMLElementTagNameMap[K] {
  const node = doc.createElement(name);
  node.className = className;
  return node;
}

export function timelineToolbarOptions(labels: TimelineLabels) {
  const dropdown = { nativeTabNavigation: true, topLayer: true };
  return {
    scales: scales.map((value) => ({ value, label: labels[value] })),
    sorts: [
      { value: 'project' as const, label: labels.projectOrder },
      { value: 'workstream' as const, label: labels.workstreamOrder },
    ],
    categories: categories.map((value) => ({
      value,
      label: labels.categories[value],
    })),
    sortConfig: { ...dropdown, ariaLabel: labels.sort },
    categoryConfig: {
      ...dropdown,
      ariaLabel: labels.filter,
      selectedDisplay: 'count' as const,
    },
    teamConfig: { ...dropdown, ariaLabel: labels.filterTeam },
  };
}

export function toggleTeammate(people: string[], person: string) {
  return people.includes(person)
    ? people.filter((value) => value !== person)
    : [...people, person];
}

export function selectedStrings(value: unknown): string[] {
  return (Array.isArray(value) ? value : [value]).filter(
    (item): item is string => typeof item === 'string',
  );
}

export function renderTimelineDateTrigger(
  range: string,
  {
    children: _date,
    ...trigger
  }: Parameters<
    NonNullable<Parameters<typeof DatePicker>[0]['renderTrigger']>
  >[0],
) {
  return renderControl(
    h,
    'button',
    { ...trigger, class: 'project-timeline__range rv-btn-ghost' },
    h('span', { 'aria-live': 'polite' }, range),
  );
}
