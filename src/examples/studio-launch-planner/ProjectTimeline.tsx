import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  GridControl,
  GridControlsProvider,
  RevoGrid,
} from '@revolist/react-datagrid';
import { EventSchedulerPlugin } from '@revolist/scheduler';
import {
  DatePicker,
  Dropdown,
  MultiSelect,
  SegmentedSwitch,
  Switch,
} from '@revolist/ui/react';
import { createProjectTimeline } from './demo';
import { iconMask } from './assets';
import { timelineLabels as labels } from './labels';
import { bindTeamTooltips, teammateOptions } from './team-filter';
import {
  selectedStrings,
  timelineToolbarOptions,
  toggleTeammate,
} from './toolbar';
import './styles.scss';
import './cards.scss';

const options = timelineToolbarOptions(labels);

export default function ProjectTimeline({
  isDark = false,
}: {
  rows?: unknown[];
  isDark?: boolean;
}) {
  const model = useMemo(() => createProjectTimeline(), []);
  const plugins = useMemo(() => [EventSchedulerPlugin], []);
  const schedulerProps = {
    eventScheduler: model.config,
    eventSchedulerResources: model.resources,
  };
  const header = useRef<HTMLElement>(null);
  const [state, setState] = useState(() => model.toolbarState());
  const update = (patch: Parameters<typeof model.setToolbar>[0]) =>
    setState(model.setToolbar(patch));
  useEffect(() => {
    if (header.current) return bindTeamTooltips(header.current);
  }, []);

  return (
    <GridControlsProvider>
      <section className="project-timeline">
        <header ref={header} className="project-timeline__header">
          <div className="project-timeline__toolbar">
            <div className="project-timeline__navigation">
              <SegmentedSwitch
                value={state.scale}
                options={options.scales}
                ariaLabel={labels.scale}
                onChange={(scale) => {
                  if (scale === 'day' || scale === 'week' || scale === 'month')
                    update({ scale });
                }}
              />
              <div className="project-timeline__dates rv-btn-group">
                <button
                  type="button"
                  className="rv-btn rv-btn-ghost"
                  aria-label={labels.previous}
                  onClick={() => setState(model.step(-1))}
                >
                  <span
                    className="project-timeline-icon"
                    aria-hidden="true"
                    style={
                      { '--icon': iconMask('previous') } as React.CSSProperties
                    }
                  />
                </button>
                <DatePicker
                  locale="en-GB"
                  value={state.anchor}
                  dateInput={false}
                  label={labels.chooseDate}
                  openLabel={`${state.range}, ${labels.chooseDate}`}
                  onChange={(date) => setState(model.goTo(date))}
                  renderTrigger={({ children: _date, ...trigger }) => (
                    <button
                      {...trigger}
                      className="rv-btn rv-btn-ghost project-timeline__range"
                    >
                      <span aria-live="polite">{state.range}</span>
                    </button>
                  )}
                />
                <button
                  type="button"
                  className="rv-btn rv-btn-ghost"
                  aria-label={labels.next}
                  onClick={() => setState(model.step(1))}
                >
                  <span
                    className="project-timeline-icon"
                    aria-hidden="true"
                    style={
                      { '--icon': iconMask('next') } as React.CSSProperties
                    }
                  />
                </button>
              </div>
            </div>
            <div className="project-timeline__controls">
              <Switch
                className="project-timeline__done"
                labelPosition="before"
                label={labels.showDone}
                checked={state.showDone}
                onChange={(showDone) => update({ showDone })}
              />
              <Dropdown
                source={options.sorts}
                value={state.sort}
                config={options.sortConfig}
                onChange={(sort) => {
                  if (sort === 'project' || sort === 'workstream')
                    update({ sort });
                }}
              />
              <MultiSelect
                className="project-timeline__category-picker"
                style={{ '--icon': iconMask('filter') }}
                source={options.categories}
                value={state.categories}
                placeholder={labels.filter}
                config={options.categoryConfig}
                onChange={(value) =>
                  update({ categories: selectedStrings(value) })
                }
              />
              <div
                className="project-timeline__team"
                role="group"
                aria-label={labels.team}
              >
                {teammateOptions.map((person) => (
                  <button
                    key={person.value}
                    type="button"
                    className="project-timeline__control project-timeline__member"
                    aria-pressed={state.people.includes(person.value)}
                    aria-label={labels.filterPerson(person.label)}
                    onClick={() =>
                      update({
                        people: toggleTeammate(state.people, person.value),
                      })
                    }
                  >
                    <img
                      className="project-timeline__portrait"
                      src={person.avatarUrl}
                      alt=""
                    />
                  </button>
                ))}
                <MultiSelect
                  className="project-timeline__team-picker"
                  source={teammateOptions}
                  value={state.people}
                  config={options.teamConfig}
                  onChange={(value) =>
                    update({ people: selectedStrings(value) })
                  }
                  renderSelectedValue={() => (
                    <span
                      className="project-timeline-icon"
                      aria-hidden="true"
                      style={
                        { '--icon': iconMask('plus') } as React.CSSProperties
                      }
                    />
                  )}
                  renderOption={(option) => (
                    <span className="project-timeline__assigned-person">
                      <img src={String(option.avatarUrl)} alt="" />
                      <span>{option.label}</span>
                    </span>
                  )}
                />
              </div>
            </div>
          </div>
          <GridControl mount={model.mountGridEffects} />
        </header>
        <div className="project-timeline__schedule">
          <RevoGrid
            className="project-timeline__grid demo-preview-content-sized-grid"
            hideAttribution
            theme={isDark ? 'darkMaterial' : 'material'}
            plugins={plugins}
            columns={model.columns}
            source={model.events}
            {...schedulerProps}
          />
        </div>
      </section>
    </GridControlsProvider>
  );
}
