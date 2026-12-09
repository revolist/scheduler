<template>
  <GridControlsProvider>
    <section class="project-timeline">
      <header ref="header" class="project-timeline__header">
        <div class="project-timeline__toolbar">
          <div class="project-timeline__navigation">
            <SegmentedSwitch
              :value="state.scale"
              :options="options.scales"
              :ariaLabel="labels.scale"
              :onChange="setScale"
            />
            <div class="project-timeline__dates rv-btn-group">
              <button
                type="button"
                class="rv-btn rv-btn-ghost"
                :aria-label="labels.previous"
                @click="state = model.step(-1)"
              >
                <span
                  class="project-timeline-icon"
                  aria-hidden="true"
                  :style="{ '--icon': iconMask('previous') }"
                />
              </button>
              <DatePicker
                locale="en-GB"
                :value="state.anchor"
                :dateInput="false"
                :label="labels.chooseDate"
                :openLabel="`${state.range}, ${labels.chooseDate}`"
                :renderTrigger="dateTrigger"
                :onChange="goTo"
              />
              <button
                type="button"
                class="rv-btn rv-btn-ghost"
                :aria-label="labels.next"
                @click="state = model.step(1)"
              >
                <span
                  class="project-timeline-icon"
                  aria-hidden="true"
                  :style="{ '--icon': iconMask('next') }"
                />
              </button>
            </div>
          </div>
          <div class="project-timeline__controls">
            <Switch
              className="project-timeline__done"
              labelPosition="before"
              :label="labels.showDone"
              :checked="state.showDone"
              :onChange="(showDone) => update({ showDone })"
            />
            <Dropdown
              :source="options.sorts"
              :value="state.sort"
              :config="options.sortConfig"
              :onChange="setSort"
            />
            <MultiSelect
              className="project-timeline__category-picker"
              :style="{ '--icon': iconMask('filter') }"
              :source="options.categories"
              :value="state.categories"
              :placeholder="labels.filter"
              :config="options.categoryConfig"
              :onChange="
                (value) => update({ categories: selectedStrings(value) })
              "
            />
            <div
              class="project-timeline__team"
              role="group"
              :aria-label="labels.team"
            >
              <button
                v-for="person in teammateOptions"
                :key="person.value"
                type="button"
                class="project-timeline__control project-timeline__member"
                :aria-pressed="state.people.includes(person.value)"
                :aria-label="labels.filterPerson(person.label)"
                @click="
                  update({ people: toggleTeammate(state.people, person.value) })
                "
              >
                <img
                  class="project-timeline__portrait"
                  :src="person.avatarUrl"
                  alt=""
                />
              </button>
              <MultiSelect
                className="project-timeline__team-picker"
                :source="teammateOptions"
                :value="state.people"
                :config="options.teamConfig"
                :onChange="
                  (value) => update({ people: selectedStrings(value) })
                "
              >
                <template #selectedValue>
                  <span
                    class="project-timeline-icon"
                    aria-hidden="true"
                    :style="{ '--icon': iconMask('plus') }"
                  />
                </template>
                <template #option="{ option }">
                  <span class="project-timeline__assigned-person"
                    ><img :src="String(option.avatarUrl)" alt="" /><span>{{
                      option.label
                    }}</span></span
                  >
                </template>
              </MultiSelect>
            </div>
          </div>
        </div>
        <GridControl :mount="model.mountGridEffects" />
      </header>
      <div class="project-timeline__schedule">
        <RevoGrid
          class="project-timeline__grid demo-preview-content-sized-grid"
          hide-attribution
          theme="material"
          :plugins="plugins"
          :columns="model.columns"
          :source="events"
          :event-scheduler.prop="model.config"
          :event-scheduler-resources.prop="model.resources"
        />
      </div>
    </section>
  </GridControlsProvider>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue';
import RevoGrid, {
  GridControl,
  GridControlsProvider,
} from '@revolist/vue3-datagrid';
import { EventSchedulerPlugin } from '@revolist/scheduler';
import {
  DatePicker,
  Dropdown,
  MultiSelect,
  SegmentedSwitch,
  Switch,
} from '@revolist/ui/vue';
import type { ISODateString } from '@revolist/ui/dates';
import { createProjectTimeline } from './demo';
import { iconMask } from './assets';
import { timelineLabels as labels } from './labels';
import { bindTeamTooltips, teammateOptions } from './team-filter';
import {
  renderTimelineDateTrigger,
  selectedStrings,
  timelineToolbarOptions,
  toggleTeammate,
} from './toolbar';
import './styles.scss';
import './cards.scss';

const model = createProjectTimeline();
const plugins = [EventSchedulerPlugin];
const events = ref(model.events);
const header = useTemplateRef<HTMLElement>('header');
const options = timelineToolbarOptions(labels);
const state = ref(model.toolbarState());

function update(patch: Parameters<typeof model.setToolbar>[0]) {
  state.value = model.setToolbar(patch);
}
function setScale(scale: unknown) {
  if (scale === 'day' || scale === 'week' || scale === 'month')
    update({ scale });
}
function setSort(sort: unknown) {
  if (sort === 'project' || sort === 'workstream') update({ sort });
}
function goTo(date?: ISODateString) {
  state.value = model.goTo(date);
}
function dateTrigger(props: Parameters<typeof renderTimelineDateTrigger>[1]) {
  return renderTimelineDateTrigger(state.value.range, props);
}

let disposeTooltips: (() => void) | undefined;

onMounted(() => {
  if (header.value) disposeTooltips = bindTeamTooltips(header.value);
});

onBeforeUnmount(() => disposeTooltips?.());
</script>
