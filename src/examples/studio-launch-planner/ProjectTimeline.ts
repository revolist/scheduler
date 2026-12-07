import { defineCustomElements } from '@revolist/revogrid/loader';
import { EventSchedulerPlugin } from '@revolist/scheduler';
import { createProjectTimeline } from './demo';
import './styles.scss';
import './cards.scss';

defineCustomElements();

export function load(parentSelector: string, _rows: unknown[] = []) {
  const parent = document.querySelector(parentSelector);
  if (!parent) {
    return () => {};
  }
  const doc = parent.ownerDocument;
  const model = createProjectTimeline();
  const view = doc.createElement('section');
  const toolbar = doc.createElement('header');
  const schedule = doc.createElement('div');
  const grid = createGrid(doc, model);
  view.className = 'project-timeline';
  toolbar.className = 'project-timeline__header';
  schedule.className = 'project-timeline__schedule';
  schedule.append(grid);
  view.append(toolbar, schedule);
  parent.append(view);
  grid.source = model.events;
  model.connect(grid, toolbar);

  return () => {
    model.destroy();
    view.remove();
  };
}

function createGrid(
  doc: Document,
  model: ReturnType<typeof createProjectTimeline>,
) {
  const grid = doc.createElement('revo-grid');
  grid.className = 'project-timeline__grid demo-preview-content-sized-grid';
  grid.hideAttribution = true;
  grid.theme = 'material';
  grid.plugins = [EventSchedulerPlugin];
  grid.columns = model.columns;
  grid.eventScheduler = model.config;
  grid.eventSchedulerResources = model.resources;
  return grid;
}
