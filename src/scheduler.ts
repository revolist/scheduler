import { defineCustomElements } from '@revolist/revogrid/loader';
defineCustomElements();

import {
  EventSchedulerPlugin,
  type EventSchedulerEntityId,
  type EventSchedulerEventEntity,
  type EventSchedulerEventSelectedDetail,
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
  SCHEDULER_SIDEBAR_TAG,
  type SchedulerSidebarElement,
  SCHEDULER_DIALOG_TAG,
  SCHEDULER_HEADER_TAG,
  defineSchedulerShellElements,
  type SchedulerDialogElement,
  type SchedulerDialogSubmitDetail,
  type SchedulerHeaderCalendarChangeDetail,
  type SchedulerHeaderElement,
  type SchedulerHeaderNavigateDetail,
  type SchedulerHeaderViewChangeDetail,
  type SchedulerHeaderWorkspaceChangeDetail,
} from './components';
import './styles.scss';

defineSchedulerShellElements();

const { isDark } = currentTheme();

export function load(parentSelector: string) {
  const parent = document.querySelector(parentSelector);
  if (!parent) {
    return () => {};
  }

  const root = document.createElement('section');
  const main = document.createElement('div');
  const sidebar = document.createElement(
    SCHEDULER_SIDEBAR_TAG,
  ) as SchedulerSidebarElement;
  const header = document.createElement(
    SCHEDULER_HEADER_TAG,
  ) as SchedulerHeaderElement;
  const grid = document.createElement('revo-grid');
  const tableWorkspace = document.createElement('div');
  tableWorkspace.className = 'event-scheduler-table-workspace';
  const table = document.createElement('revo-grid');
  tableWorkspace.append(table);
  const dialog = document.createElement(
    SCHEDULER_DIALOG_TAG,
  ) as SchedulerDialogElement;
  let activeView: ShiftWeekDemoView = initialShiftWeekDemoView;
  let workspaceView: ShiftWeekWorkspaceView = initialShiftWeekWorkspaceView;
  let activeCalendar: ShiftWeekDemoCalendar = initialShiftWeekCalendar;
  let anchorDate = initialShiftWeekAnchorDate;
  let selectedEventIds: readonly EventSchedulerEntityId[] = [];
  let sidebarFilters = createShiftWeekSidebarFilters();
  let newEventForm: ShiftWeekNewEventForm | null = null;
  let schedulerEvents = createShiftWeekDataset(anchorDate);

  root.className = 'event-scheduler-shift-week-demo';
  main.className = 'event-scheduler-shift-week-main';
  grid.className = 'event-scheduler-shift-week-grid';
  grid.theme = isDark() ? 'darkMaterial' : 'material';
  grid.hideAttribution = true;
  grid.plugins = [EventSchedulerPlugin];
  grid.columns = getShiftWeekResourceColumns();
  table.theme = isDark() ? 'darkMaterial' : 'material';
  const disconnectTheme = observeCurrentTheme((darkTheme) => {
    const theme = darkTheme ? 'darkMaterial' : 'material';
    grid.theme = theme;
    table.theme = theme;
  });
  table.hideAttribution = true;
  table.readonly = true;
  table.plugins = [
    AdvanceFilterPlugin,
    ColumnStretchPlugin,
    GridConfiguratorPlugin,
    RowOddPlugin,
  ];
  table.columns = getShiftWeekTableColumns();
  table.filter = {};
  table.stretch = 'all';
  table.gridConfigurator = { miniMode: true, resizable: true };
  grid.eventScheduler = createShiftWeekConfig(
    activeView,
    anchorDate,
    activeCalendar,
    selectedEventIds,
    [],
    workspaceView,
    sidebarFilters,
  );
  grid.source = schedulerEvents;
  grid.eventSchedulerResources = shiftResources.map((resource) => ({
    ...resource,
  }));
  table.className = 'event-scheduler-shift-week-table';
  table.setAttribute('role', 'region');
  table.setAttribute('aria-label', 'Scheduled events table');
  tableWorkspace.hidden = true;

  function renderSidebar() {
    sidebar.model =
      workspaceView === 'calendar'
        ? {
            date: anchorDate,
            events: schedulerEvents,
            resources: shiftResources,
            config: grid.eventScheduler,
            search: sidebarFilters.search,
            selectedResourceIds: sidebarFilters.resourceIds,
          }
        : null;
  }
  sidebar.addEventListener('scheduler-sidebar-date-change', (event) => {
    anchorDate = (event as CustomEvent<{ date: string }>).detail.date;
    refreshRange();
  });
  sidebar.addEventListener('scheduler-sidebar-filter-change', (event) => {
    sidebarFilters = (
      event as CustomEvent<
        import('@revolist/scheduler').SchedulerSidebarFilters
      >
    ).detail;
    applySchedulerConfig();
  });
  const applySchedulerConfig = () => {
    grid.eventScheduler = createShiftWeekConfig(
      activeView,
      anchorDate,
      activeCalendar,
      selectedEventIds,
      [],
      workspaceView,
      sidebarFilters,
    );
    renderSidebar();
  };
  const renderTable = () => {
    table.source = getShiftWeekTableRows(schedulerEvents);
  };
  const renderNewEventDialog = () => {
    dialog.model = newEventForm
      ? {
          form: newEventForm,
          teamMembers: shiftWeekTeamMembers,
          typeOptions: shiftWeekNewEventTypeOptions,
          statusOptions: shiftWeekNewEventStatusOptions,
        }
      : null;
  };
  const closeNewEvent = () => {
    newEventForm = null;
    renderNewEventDialog();
  };
  const renderWorkspace = () => {
    root.classList.toggle(
      'event-scheduler-shift-week-demo--calendar',
      workspaceView === 'calendar',
    );
    sidebar.hidden = workspaceView !== 'calendar';
    renderSidebar();
    const tableActive = workspaceView === 'table';
    grid.classList.toggle(
      'event-scheduler-shift-week-grid--hidden',
      tableActive,
    );
    grid.hidden = tableActive;
    tableWorkspace.hidden = !tableActive;
    if (tableActive) renderTable();
  };
  const refreshRange = () => {
    selectedEventIds = [];
    applySchedulerConfig();
    renderToolbar();
    renderWorkspace();
  };
  const setView = (view: ShiftWeekDemoView) => {
    activeView = view === 'resource' ? 'week' : view;
    if (view === 'resource') {
      workspaceView = 'resource';
    }
    anchorDate = normalizeShiftWeekAnchorDate(view, anchorDate);
    refreshRange();
  };
  const setWorkspace = (view: ShiftWeekWorkspaceView) => {
    workspaceView = view;
    if (view === 'calendar' && activeView === 'resource') {
      activeView = 'week';
      refreshRange();
      return;
    }
    renderToolbar();
    applySchedulerConfig();
    renderWorkspace();
  };
  const renderToolbar = () => {
    header.model = {
      workspaceView,
      activeView,
      activeCalendar,
      title: getShiftWeekRangeTitle(activeView, anchorDate),
      subtitle: getShiftWeekSubtitle(anchorDate, activeView),
      views: shiftWeekDemoViews,
      viewLabels: shiftWeekViewLabels,
      calendarOptions: shiftWeekCalendarOptions,
    };
  };
  const moveRange = (direction: -1 | 1) => {
    anchorDate = navigateShiftWeekAnchorDate(activeView, anchorDate, direction);
    refreshRange();
  };
  header.addEventListener('scheduler-header-navigate', (event) => {
    const { action } = (event as CustomEvent<SchedulerHeaderNavigateDetail>)
      .detail;
    if (action === 'previous') moveRange(-1);
    else if (action === 'next') moveRange(1);
    else {
      anchorDate = getTodayAnchorDate(activeView);
      refreshRange();
    }
  });
  header.addEventListener('scheduler-header-view-change', (event) => {
    setView(
      (event as CustomEvent<SchedulerHeaderViewChangeDetail>).detail.view,
    );
  });
  header.addEventListener('scheduler-header-calendar-change', (event) => {
    activeCalendar = (event as CustomEvent<SchedulerHeaderCalendarChangeDetail>)
      .detail.calendar;
    refreshRange();
  });
  header.addEventListener('scheduler-header-workspace-change', (event) => {
    setWorkspace(
      (event as CustomEvent<SchedulerHeaderWorkspaceChangeDetail>).detail.view,
    );
  });
  dialog.addEventListener('scheduler-dialog-close', closeNewEvent);
  dialog.addEventListener('scheduler-dialog-submit', (event) => {
    newEventForm = (event as CustomEvent<SchedulerDialogSubmitDetail>).detail
      .form;
    schedulerEvents = [
      ...schedulerEvents,
      createShiftWeekManualEvent(newEventForm),
    ];
    grid.source = schedulerEvents;
    applySchedulerConfig();
    closeNewEvent();
    renderTable();
  });
  const syncEvents = (event?: Event) => {
    const events = (
      event as
        | CustomEvent<{ events?: readonly EventSchedulerEventEntity[] }>
        | undefined
    )?.detail?.events;
    schedulerEvents = [...(events ?? grid.source)];
    applySchedulerConfig();
    renderTable();
  };
  const handleBeforeEventSelect = (event: Event) => {
    event.preventDefault();
    selectedEventIds = [
      ...(event as CustomEvent<EventSchedulerEventSelectedDetail>).detail
        .eventIds,
    ];
    applySchedulerConfig();
  };
  const handleNavigateRequest = (event: Event) => {
    const action = (
      event as CustomEvent<{ action: 'previous' | 'next' | 'today' }>
    ).detail.action;
    if (action === 'previous') {
      moveRange(-1);
    } else if (action === 'next') {
      moveRange(1);
    } else {
      anchorDate = getTodayAnchorDate(activeView);
      refreshRange();
    }
  };
  const handleViewRequest = (event: Event) => {
    const { view, date } = (
      event as CustomEvent<{ view: ShiftWeekDemoView; date?: string }>
    ).detail;
    if (
      view === 'day' ||
      view === 'week' ||
      view === 'month' ||
      view === 'year' ||
      view === 'resource'
    ) {
      if (date) anchorDate = date;
      setView(view);
    }
  };
  const handleOpenShiftAssignRequest = (event: Event) => {
    schedulerEvents = [
      ...schedulerEvents,
      createShiftWeekAssignedOpenShift(
        (
          event as CustomEvent<
            Parameters<typeof createShiftWeekAssignedOpenShift>[0]
          >
        ).detail,
      ),
    ];
    grid.source = schedulerEvents;
    applySchedulerConfig();
    renderTable();
  };
  const handleResourceReassignRequest = (event: Event) => {
    schedulerEvents = [
      ...reassignShiftWeekEvent(
        schedulerEvents,
        (event as CustomEvent<Parameters<typeof reassignShiftWeekEvent>[1]>)
          .detail,
      ),
    ];
    grid.source = schedulerEvents;
    applySchedulerConfig();
    renderTable();
  };
  grid.addEventListener('gridedit', syncEvents);
  grid.addEventListener('event-scheduler-event-created', syncEvents);
  grid.addEventListener('event-scheduler-event-changed', syncEvents);
  grid.addEventListener('event-scheduler-event-deleted', syncEvents);
  grid.addEventListener(
    'event-scheduler-before-event-select',
    handleBeforeEventSelect,
  );
  grid.addEventListener(
    'event-scheduler-navigate-request',
    handleNavigateRequest,
  );
  grid.addEventListener(
    'event-scheduler-open-shift-assign-request',
    handleOpenShiftAssignRequest,
  );
  grid.addEventListener(
    'event-scheduler-resource-reassign-request',
    handleResourceReassignRequest,
  );
  grid.addEventListener('event-scheduler-view-request', handleViewRequest);

  renderToolbar();
  renderWorkspace();
  renderNewEventDialog();
  main.append(header, grid, tableWorkspace);
  root.append(sidebar, main, dialog);
  parent.appendChild(root);

  return () => {
    disconnectTheme();
    grid.removeEventListener('gridedit', syncEvents);
    grid.removeEventListener('event-scheduler-event-created', syncEvents);
    grid.removeEventListener('event-scheduler-event-changed', syncEvents);
    grid.removeEventListener('event-scheduler-event-deleted', syncEvents);
    grid.removeEventListener(
      'event-scheduler-before-event-select',
      handleBeforeEventSelect,
    );
    grid.removeEventListener(
      'event-scheduler-navigate-request',
      handleNavigateRequest,
    );
    grid.removeEventListener(
      'event-scheduler-open-shift-assign-request',
      handleOpenShiftAssignRequest,
    );
    grid.removeEventListener(
      'event-scheduler-resource-reassign-request',
      handleResourceReassignRequest,
    );
    grid.removeEventListener('event-scheduler-view-request', handleViewRequest);
    root.remove();
  };
}
