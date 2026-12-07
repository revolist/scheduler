import type { EventSchedulerTimelineColumn } from '@revolist/scheduler';
import { getRange, monthLayout, type TimelineScale } from './calendar';

/** Wait for the new axis before scrolling so it uses the replacement columns. */
export function resetCalendarViewport(
  grid: HTMLRevoGridElement,
  {
    anchor,
    scale,
    width,
    signal,
    isCurrent,
  }: {
    anchor: string;
    scale: TimelineScale;
    width: number;
    signal?: AbortSignal;
    isCurrent: () => boolean;
  },
) {
  const view = grid.ownerDocument.defaultView;
  if (!view) {
    return;
  }
  const isActive = () => !signal?.aborted && isCurrent();
  const range = getRange(anchor, scale);
  const slotMinutes = scale === 'day' ? 60 : 1440;
  const scroll = () => {
    if (!isActive()) {
      return;
    }
    if (scale === 'month') {
      const { days, columnSize } = monthLayout(range, width);
      const center = Math.max(0, Math.round((days * columnSize - width) / 2));
      centerMonthViewport(grid, view, center, isActive);
    } else {
      void grid.scrollToCoordinate({ x: 0 });
    }
  };
  grid.addEventListener(
    'aftercolumnsset',
    function onColumns({ detail }) {
      if (!isActive()) {
        grid.removeEventListener('aftercolumnsset', onColumns);
        return;
      }
      const axis = detail.columns.columns
        .rgCol as Partial<EventSchedulerTimelineColumn>[];
      if (!matchesAxis(axis, range, slotMinutes)) {
        return;
      }
      grid.removeEventListener('aftercolumnsset', onColumns);
      if (scale === 'month') {
        // Allow the grid's viewport to settle after a resize before centering.
        view.requestAnimationFrame(() => view.requestAnimationFrame(scroll));
      } else {
        view.requestAnimationFrame(scroll);
      }
    },
    { signal },
  );
}

function matchesAxis(
  axis: readonly Partial<EventSchedulerTimelineColumn>[],
  range: ReturnType<typeof getRange>,
  slotMinutes: number,
) {
  const first = axis[0];
  return (
    first?.eventSchedulerDate === range.start &&
    first.eventSchedulerEndMinutes === slotMinutes &&
    axis.at(-1)?.eventSchedulerDate === range.end
  );
}

function centerMonthViewport(
  grid: HTMLRevoGridElement,
  view: Window,
  x: number,
  isCurrent: () => boolean,
) {
  if (!x) {
    void grid.scrollToCoordinate({ x });
    return;
  }

  const pending = new AbortController();
  const { signal } = pending;
  let coordinate: number | undefined;
  grid.addEventListener(
    'viewportscroll',
    ({ detail }) => {
      if (detail.dimension === 'rgCol') {
        coordinate = detail.coordinate;
      }
    },
    { signal },
  );
  const cancel = () => pending.abort();
  grid.addEventListener('wheel', cancel, { signal });
  grid.addEventListener('pointerdown', cancel, { signal });
  grid.addEventListener('keydown', cancel, { signal });
  void grid.scrollToCoordinate({ x });

  // The pane can restore its previous scroll position after replacing its columns.
  view.setTimeout(() => {
    if (!signal.aborted && isCurrent() && coordinate !== x) {
      void grid.scrollToCoordinate({ x });
    }
    cancel();
  }, 100);
}
