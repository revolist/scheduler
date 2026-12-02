<template>
  <Teleport v-if="workspaceTarget" :to="workspaceTarget">
    <SegmentedSwitch
      :value="workspaceView"
      :options="workspaceOptions"
      aria-label="Scheduler workspace"
      @update:model-value="setWorkspace"
    />
  </Teleport>
  <section
    class="event-scheduler-shift-week-demo"
    :class="{
      'event-scheduler-shift-week-demo--calendar': workspaceView === 'calendar',
      'event-scheduler-shift-week-demo--external-workspace': !!workspaceTarget,
    }"
  >
    <revogr-scheduler-sidebar
      v-if="workspaceView === 'calendar'"
      :model.prop="sidebarModel"
      @scheduler-sidebar-date-change="handleSidebarDate"
      @scheduler-sidebar-filter-change="handleSidebarFilters"
    />
    <div class="event-scheduler-shift-week-main">
      <revogr-scheduler-header
        :model.prop="headerModel"
        @scheduler-header-calendar-change="handleHeaderCalendarChange"
        @scheduler-header-navigate="handleHeaderNavigate"
        @scheduler-header-view-change="handleHeaderViewChange"
        @scheduler-header-workspace-change="handleHeaderWorkspaceChange"
      />
      <div
        v-if="workspaceView === 'table'"
        class="event-scheduler-table-workspace"
      >
        <RevoGrid
          class="event-scheduler-shift-week-table"
          hide-attribution
          readonly
          :theme="isDark ? 'darkMaterial' : 'material'"
          :plugins="tablePlugins"
          :stretch.prop="'all'"
          :gridConfigurator.prop="tableConfigurator"
          :filter="{}"
          :source="filteredTableRows"
          :columns="tableColumns"
        />
      </div>
      <template v-else>
        <RevoGrid
          class="event-scheduler-shift-week-grid"
          hide-attribution
          :theme="isDark ? 'darkMaterial' : 'material'"
          :plugins="plugins"
          :source="schedulerEvents"
          :columns="columns"
          :event-scheduler.prop="schedulerConfig"
          :event-scheduler-resources.prop="resources"
          @gridedit="handleSchedulerEvents"
          @event-scheduler-event-created="handleSchedulerEvents"
          @event-scheduler-event-changed="handleSchedulerEvents"
          @event-scheduler-event-deleted="handleSchedulerEvents"
          @event-scheduler-before-event-select="handleBeforeEventSelect"
          @event-scheduler-navigate-request="handleNavigateRequest"
          @event-scheduler-open-shift-assign-request="
            handleOpenShiftAssignRequest
          "
          @event-scheduler-resource-reassign-request="
            handleResourceReassignRequest
          "
          @event-scheduler-view-request="handleViewRequest"
        />
      </template>
    </div>
    <revogr-scheduler-dialog
      :model.prop="dialogModel"
      @scheduler-dialog-close="closeNewEvent"
      @scheduler-dialog-submit="handleDialogSubmit"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import RevoGrid from '@revolist/vue3-datagrid';
import { SegmentedSwitch } from '@revolist/ui/vue';
import {
  EventSchedulerPlugin,
  type EventSchedulerEntityId,
  type EventSchedulerEventEntity,
  type EventSchedulerEventSelectedDetail,
  type EventSchedulerOpenShiftAssignRequestDetail,
  type EventSchedulerResourceReassignRequestDetail,
} from '@revolist/scheduler';
import {
  AdvanceFilterPlugin,
  ColumnStretchPlugin,
  GridConfiguratorPlugin,
  RowOddPlugin,
} from '@revolist/revogrid-pro';
import { currentTheme, observeCurrentTheme } from './shared/theme';
import {
  createShiftWeekAssignedOpenShift,
  createShiftWeekConfig,
  createShiftWeekSidebarFilters,
  createShiftWeekDataset,
  createShiftWeekManualEvent,
  getShiftWeekRangeTitle,
  getShiftWeekSubtitle,
  getShiftWeekTableRows,
  getShiftWeekTableColumns,
  getShiftWeekResourceColumns,
  getTodayAnchorDate,
  initialShiftWeekCalendar,
  initialShiftWeekAnchorDate,
  initialShiftWeekDemoView,
  initialShiftWeekWorkspaceView,
  navigateShiftWeekAnchorDate,
  normalizeShiftWeekAnchorDate,
  reassignShiftWeekEvent,
  shiftWeekCalendarOptions,
  shiftWeekNewEventStatusOptions,
  shiftWeekNewEventTypeOptions,
  shiftResources,
  shiftWeekDemoViews,
  shiftWeekTeamMembers,
  shiftWeekViewLabels,
  type ShiftWeekDemoCalendar,
  type ShiftWeekDemoView,
  type ShiftWeekNewEventForm,
  type ShiftWeekWorkspaceView,
} from './data';
import {
  defineSchedulerShellElements,
  type SchedulerDialogSubmitDetail,
  type SchedulerHeaderCalendarChangeDetail,
  type SchedulerHeaderNavigateDetail,
  type SchedulerHeaderViewChangeDetail,
  type SchedulerHeaderWorkspaceChangeDetail,
} from './components';
import './styles.scss';

defineSchedulerShellElements();

defineProps<{ workspaceTarget?: string }>();
const workspaceOptions = [
  { value: 'resource', label: 'Resource' },
  { value: 'calendar', label: 'Calendar' },
  { value: 'table', label: 'Table' },
];

const isDark = ref(currentTheme().isDark());
let disconnectTheme: (() => void) | undefined;

onMounted(() => {
  disconnectTheme = observeCurrentTheme((value) => {
    isDark.value = value;
  });
});
onBeforeUnmount(() => disconnectTheme?.());

const plugins = [EventSchedulerPlugin];
const tablePlugins = [
  AdvanceFilterPlugin,
  ColumnStretchPlugin,
  GridConfiguratorPlugin,
  RowOddPlugin,
];
const tableConfigurator = { miniMode: true, resizable: true };
const tableColumns = getShiftWeekTableColumns();
const columns = getShiftWeekResourceColumns();
const activeView = ref<ShiftWeekDemoView>(initialShiftWeekDemoView);
const workspaceView = ref<ShiftWeekWorkspaceView>(
  initialShiftWeekWorkspaceView,
);
const anchorDate = ref(initialShiftWeekAnchorDate);
const activeCalendar = ref<ShiftWeekDemoCalendar>(initialShiftWeekCalendar);
const selectedEventIds = ref<readonly EventSchedulerEntityId[]>([]);
const viewLabels = shiftWeekViewLabels;
const viewKeys = shiftWeekDemoViews;
const calendarOptions = shiftWeekCalendarOptions;
const teamMembers = shiftWeekTeamMembers;
const newEventStatusOptions = shiftWeekNewEventStatusOptions;
const newEventTypeOptions = shiftWeekNewEventTypeOptions;
const newEventForm = ref<ShiftWeekNewEventForm | null>(null);
const schedulerEvents = ref(createShiftWeekDataset(anchorDate.value));
const resources = ref(shiftResources.map((resource) => ({ ...resource })));
const filteredTableRows = computed(() =>
  getShiftWeekTableRows(schedulerEvents.value),
);
const sidebarFilters = ref(createShiftWeekSidebarFilters());
const schedulerConfig = computed(() =>
  createShiftWeekConfig(
    activeView.value,
    anchorDate.value,
    activeCalendar.value,
    selectedEventIds.value,
    [],
    workspaceView.value,
    sidebarFilters.value,
  ),
);
const sidebarModel = computed(() => ({
  date: anchorDate.value,
  events: schedulerEvents.value,
  resources: resources.value,
  config: schedulerConfig.value,
  search: sidebarFilters.value.search,
  selectedResourceIds: sidebarFilters.value.resourceIds,
}));
function handleSidebarDate(event: CustomEvent<{ date: string }>) {
  anchorDate.value = event.detail.date;
  selectedEventIds.value = [];
}
function handleSidebarFilters(
  event: CustomEvent<import('@revolist/scheduler').SchedulerSidebarFilters>,
) {
  sidebarFilters.value = event.detail;
}
const rangeTitle = computed(() =>
  getShiftWeekRangeTitle(activeView.value, anchorDate.value),
);
const rangeSubtitle = computed(() =>
  getShiftWeekSubtitle(anchorDate.value, activeView.value),
);
const headerModel = computed(() => ({
  workspaceView: workspaceView.value,
  activeView: activeView.value,
  activeCalendar: activeCalendar.value,
  title: rangeTitle.value,
  subtitle: rangeSubtitle.value,
  views: viewKeys,
  viewLabels,
  calendarOptions,
}));
const dialogModel = computed(() =>
  newEventForm.value
    ? {
        form: newEventForm.value,
        teamMembers,
        typeOptions: newEventTypeOptions,
        statusOptions: newEventStatusOptions,
      }
    : null,
);

function setView(view: ShiftWeekDemoView, date = anchorDate.value) {
  activeView.value = view;
  if (view === 'resource') {
    workspaceView.value = 'resource';
    activeView.value = 'week';
  }
  anchorDate.value = normalizeShiftWeekAnchorDate(view, date);
  selectedEventIds.value = [];
}

function setWorkspace(view: ShiftWeekWorkspaceView) {
  workspaceView.value = view;
  if (view === 'calendar' && activeView.value === 'resource') {
    activeView.value = 'week';
  }
}

function goPrevious() {
  anchorDate.value = navigateShiftWeekAnchorDate(
    activeView.value,
    anchorDate.value,
    -1,
  );
  selectedEventIds.value = [];
}

function goNext() {
  anchorDate.value = navigateShiftWeekAnchorDate(
    activeView.value,
    anchorDate.value,
    1,
  );
  selectedEventIds.value = [];
}

function goToday() {
  anchorDate.value = getTodayAnchorDate(activeView.value);
  selectedEventIds.value = [];
}

function closeNewEvent() {
  newEventForm.value = null;
}

function submitNewEvent(form: ShiftWeekNewEventForm) {
  schedulerEvents.value = [
    ...schedulerEvents.value,
    createShiftWeekManualEvent(form),
  ];
  closeNewEvent();
}

function handleHeaderWorkspaceChange(
  event: CustomEvent<SchedulerHeaderWorkspaceChangeDetail>,
) {
  setWorkspace(event.detail.view);
}

function handleHeaderNavigate(
  event: CustomEvent<SchedulerHeaderNavigateDetail>,
) {
  handleNavigateRequest(event);
}

function handleHeaderViewChange(
  event: CustomEvent<SchedulerHeaderViewChangeDetail>,
) {
  setView(event.detail.view);
}

function handleHeaderCalendarChange(
  event: CustomEvent<SchedulerHeaderCalendarChangeDetail>,
) {
  activeCalendar.value = event.detail.calendar;
}

function handleDialogSubmit(event: CustomEvent<SchedulerDialogSubmitDetail>) {
  submitNewEvent(event.detail.form);
}

watch(activeCalendar, () => {
  selectedEventIds.value = [];
});

function handleBeforeEventSelect(
  event: CustomEvent<EventSchedulerEventSelectedDetail>,
) {
  event.preventDefault();
  selectedEventIds.value = [...event.detail.eventIds];
}

function handleSchedulerEvents(
  event: CustomEvent<{ events?: readonly EventSchedulerEventEntity[] }>,
) {
  schedulerEvents.value = [
    ...(event.detail?.events ?? (event.target as HTMLRevoGridElement).source),
  ];
}

function handleOpenShiftAssignRequest(
  event: CustomEvent<EventSchedulerOpenShiftAssignRequestDetail>,
) {
  schedulerEvents.value = [
    ...schedulerEvents.value,
    createShiftWeekAssignedOpenShift(event.detail),
  ];
}

function handleResourceReassignRequest(
  event: CustomEvent<EventSchedulerResourceReassignRequestDetail>,
) {
  schedulerEvents.value = [
    ...reassignShiftWeekEvent(schedulerEvents.value, event.detail),
  ];
}

function handleNavigateRequest(
  event: CustomEvent<{ action: 'previous' | 'next' | 'today' }>,
) {
  if (event.detail.action === 'previous') {
    goPrevious();
  } else if (event.detail.action === 'next') {
    goNext();
  } else {
    goToday();
  }
}

function handleViewRequest(
  event: CustomEvent<{ view: ShiftWeekDemoView; date?: string }>,
) {
  if (
    event.detail.view === 'day' ||
    event.detail.view === 'week' ||
    event.detail.view === 'month' ||
    event.detail.view === 'year' ||
    event.detail.view === 'resource'
  ) {
    setView(event.detail.view, event.detail.date);
  }
}
</script>
