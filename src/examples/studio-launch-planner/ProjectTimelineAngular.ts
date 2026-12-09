import {
  AfterViewInit,
  Component,
  ElementRef,
  NO_ERRORS_SCHEMA,
  OnDestroy,
  signal,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';
import {
  GridControl,
  GridControlsProvider,
  RevoGrid,
} from '@revolist/angular-datagrid';
import { EventSchedulerPlugin } from '@revolist/scheduler';
import { DatePicker } from '@revolist/ui/angular/date-picker';
import { Dropdown } from '@revolist/ui/angular/dropdown';
import { MultiSelect } from '@revolist/ui/angular/multi-select';
import { SegmentedSwitch } from '@revolist/ui/angular/segmented-switch';
import { Switch } from '@revolist/ui/angular/switch';
import type { ISODateString } from '@revolist/ui/dates';
import { h } from 'preact';
import { createProjectTimeline } from './demo';
import { iconMask } from './assets';
import { timelineLabels } from './labels';
import {
  bindTeamTooltips,
  teammateLabel,
  teammateOptions,
} from './team-filter';
import {
  renderTimelineDateTrigger,
  selectedStrings,
  timelineToolbarOptions,
  toggleTeammate,
} from './toolbar';

@Component({
  selector: 'scheduler-project-timeline',
  standalone: true,
  imports: [
    RevoGrid,
    GridControl,
    GridControlsProvider,
    DatePicker,
    Dropdown,
    MultiSelect,
    SegmentedSwitch,
    Switch,
  ],
  schemas: [NO_ERRORS_SCHEMA],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['./styles.scss', './cards.scss'],
  template: `
    <revo-grid-controls-provider>
      <section class="project-timeline">
        <header #header class="project-timeline__header">
          <div class="project-timeline__toolbar">
            <div class="project-timeline__navigation">
              <rv-segmented-switch
                [value]="state().scale"
                [options]="options.scales"
                [ariaLabel]="labels.scale"
                [onChange]="setScale"
              />
              <div class="project-timeline__dates rv-btn-group">
                <button
                  type="button"
                  class="rv-btn rv-btn-ghost"
                  [attr.aria-label]="labels.previous"
                  (click)="state.set(model.step(-1))"
                >
                  <span
                    class="project-timeline-icon"
                    aria-hidden="true"
                    [style.--icon]="icon('previous')"
                  ></span>
                </button>
                <rv-date-picker
                  locale="en-GB"
                  [value]="state().anchor"
                  [dateInput]="false"
                  [label]="labels.chooseDate"
                  [openLabel]="state().range + ', ' + labels.chooseDate"
                  [renderTrigger]="dateTrigger"
                  [onChange]="goTo"
                />
                <button
                  type="button"
                  class="rv-btn rv-btn-ghost"
                  [attr.aria-label]="labels.next"
                  (click)="state.set(model.step(1))"
                >
                  <span
                    class="project-timeline-icon"
                    aria-hidden="true"
                    [style.--icon]="icon('next')"
                  ></span>
                </button>
              </div>
            </div>
            <div class="project-timeline__controls">
              <rv-switch
                className="project-timeline__done"
                labelPosition="before"
                [label]="labels.showDone"
                [checked]="state().showDone"
                (checkedChange)="
                  state.set(model.setToolbar({ showDone: $event }))
                "
              />
              <rv-dropdown
                [source]="options.sorts"
                [value]="state().sort"
                [config]="options.sortConfig"
                [onChange]="setSort"
              />
              <rv-multi-select
                className="project-timeline__category-picker"
                [style.--icon]="icon('filter')"
                [source]="options.categories"
                [value]="state().categories"
                [placeholder]="labels.filter"
                [config]="options.categoryConfig"
                [onChange]="setCategories"
              />
              <div
                class="project-timeline__team"
                role="group"
                [attr.aria-label]="labels.team"
              >
                @for (person of team; track person.value) {
                  <button
                    type="button"
                    class="project-timeline__control project-timeline__member"
                    [attr.aria-pressed]="state().people.includes(person.value)"
                    [attr.aria-label]="labels.filterPerson(person.label)"
                    (click)="togglePerson(person.value)"
                  >
                    <img
                      class="project-timeline__portrait"
                      [src]="person.avatarUrl"
                      alt=""
                    />
                  </button>
                }
                <rv-multi-select
                  className="project-timeline__team-picker"
                  [source]="team"
                  [value]="state().people"
                  [config]="options.teamConfig"
                  [renderSelectedValue]="renderTeamTrigger"
                  [renderOption]="renderPerson"
                  [onChange]="setPeople"
                />
              </div>
            </div>
          </div>
          <revo-grid-control [mount]="model.mountGridEffects" />
        </header>
        <div class="project-timeline__schedule">
          <revo-grid
            class="project-timeline__grid demo-preview-content-sized-grid"
            [hideAttribution]="true"
            theme="material"
            [plugins]="plugins"
            [columns]="model.columns"
            [source]="model.events"
            [eventScheduler]="model.config"
            [eventSchedulerResources]="model.resources"
          ></revo-grid>
        </div>
      </section>
    </revo-grid-controls-provider>
  `,
})
export class ProjectTimelineComponent implements AfterViewInit, OnDestroy {
  @ViewChild('header', { read: ElementRef })
  header!: ElementRef<HTMLElement>;

  readonly model = createProjectTimeline();
  readonly plugins = [EventSchedulerPlugin];

  readonly labels = timelineLabels;
  readonly options = timelineToolbarOptions(this.labels);
  readonly team = teammateOptions;
  private disposeTooltips?: () => void;
  readonly icon = iconMask;
  readonly state = signal(this.model.toolbarState());

  readonly dateTrigger = (
    props: Parameters<typeof renderTimelineDateTrigger>[1],
  ) => renderTimelineDateTrigger(this.state().range, props);
  readonly renderTeamTrigger = () =>
    h('span', {
      class: 'project-timeline-icon',
      style: { '--icon': iconMask('plus') },
      'aria-hidden': 'true',
    });
  readonly renderPerson = (
    _: unknown,
    option: { label: string; avatarUrl?: unknown },
  ) => teammateLabel(option.label, String(option.avatarUrl));

  readonly setScale = (scale: unknown) => {
    if (scale === 'day' || scale === 'week' || scale === 'month') {
      this.state.set(this.model.setToolbar({ scale }));
    }
  };

  readonly setSort = (sort: unknown) => {
    if (sort === 'project' || sort === 'workstream') {
      this.state.set(this.model.setToolbar({ sort }));
    }
  };

  readonly setCategories = (value: unknown) => {
    this.state.set(
      this.model.setToolbar({ categories: selectedStrings(value) }),
    );
  };

  readonly setPeople = (value: unknown) => {
    this.state.set(this.model.setToolbar({ people: selectedStrings(value) }));
  };

  togglePerson(person: string) {
    this.setPeople(toggleTeammate(this.state().people, person));
  }

  readonly goTo = (date?: ISODateString) => {
    this.state.set(this.model.goTo(date));
  };

  ngAfterViewInit() {
    this.disposeTooltips = bindTeamTooltips(this.header.nativeElement);
  }

  ngOnDestroy() {
    this.disposeTooltips?.();
  }
}
