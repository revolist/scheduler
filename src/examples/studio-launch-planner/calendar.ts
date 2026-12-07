import {
  addDays,
  diffInCalendarDays,
  endOfMonth,
  parseIsoDate,
  startOfMonth,
} from '@revolist/ui/dates';
import type {
  EventSchedulerConfig,
  EventSchedulerEventEntity,
  EventSchedulerHeaderCustomizationConfig,
} from '@revolist/scheduler';
import { reviewDate } from './data';
import type { TimelineLabels } from './labels';

export type TimelineScale = 'day' | 'week' | 'month';
export const scales: TimelineScale[] = ['day', 'week', 'month'];
const weekViewDays = 17;

export function getRange(anchor: string, scale: TimelineScale) {
  if (scale === 'month') {
    return { start: startOfMonth(anchor), end: endOfMonth(anchor) };
  }
  return {
    start: anchor,
    end: scale === 'day' ? anchor : addDays(anchor, weekViewDays - 1),
  };
}

export function changePeriod(
  anchor: string,
  scale: TimelineScale,
  step: -1 | 1,
) {
  if (scale === 'month') {
    return step === 1
      ? addDays(endOfMonth(anchor), 1)
      : startOfMonth(addDays(startOfMonth(anchor), -1));
  }
  return addDays(anchor, step * (scale === 'week' ? 7 : 1));
}

export function createCalendar(locale: string, labels: TimelineLabels) {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
  const dates = format({ day: 'numeric', month: 'short' });
  const month = format({ month: 'long', year: 'numeric' });
  const full = format({ dateStyle: 'full' });
  const withTime = format({ dateStyle: 'medium', timeStyle: 'short' });
  const dayRange = format({ dateStyle: 'medium' });

  return {
    headers: createDateHeaders(format, full, labels),
    eventRange: (event: EventSchedulerEventEntity) =>
      formatEventRange(event, dayRange, withTime),
    config: (anchor: string, scale: TimelineScale, width: number) =>
      timeAxis(anchor, scale, width, scale === 'day' ? full : month),
    rangeLabel(anchor: string, scale: TimelineScale) {
      const { start, end } = getRange(anchor, scale);
      if (scale === 'month') {
        return month.format(parseIsoDate(start));
      }
      const from = parseIsoDate(start);
      return start === end
        ? dates.format(from)
        : `${dates.format(from)} – ${dates.format(parseIsoDate(end))}`;
    },
  };
}

function createDateHeaders(
  format: (options: Intl.DateTimeFormatOptions) => Intl.DateTimeFormat,
  full: Intl.DateTimeFormat,
  labels: TimelineLabels,
): EventSchedulerHeaderCustomizationConfig {
  const weekday = format({ weekday: 'narrow' });
  const day = format({ day: 'numeric' });
  return {
    timelineTemplate(h, context) {
      if (!context.date) {
        return context.defaultLabel;
      }
      if (context.startMinutes !== 0 || context.endMinutes !== 1440) {
        return h(
          'span',
          { class: 'project-timeline__date' },
          context.defaultLabel,
        );
      }
      const date = parseIsoDate(context.date);
      const review = context.date === reviewDate;
      return h(
        'span',
        {
          class: 'project-timeline__date',
          title: review
            ? `${labels.review} · ${full.format(date)}`
            : full.format(date),
          'aria-label': full.format(date),
        },
        [
          h(
            'span',
            { class: 'project-timeline__weekday', 'aria-hidden': 'true' },
            weekday.format(date),
          ),
          h('span', { 'aria-hidden': 'true' }, day.format(date)),
        ],
      );
    },
  };
}

function formatEventRange(
  event: EventSchedulerEventEntity,
  dayRange: Intl.DateTimeFormat,
  withTime: Intl.DateTimeFormat,
) {
  const first = parseIsoDate(event.startDateTime);
  const end = parseIsoDate(event.endDateTime);
  const dayMs = 86_400_000;
  if (first.getTime() % dayMs === 0 && end.getTime() % dayMs === 0) {
    return dayRange.formatRange(first, new Date(end.getTime() - 1));
  }
  return withTime.formatRange(first, end);
}

function timeAxis(
  anchor: string,
  scale: TimelineScale,
  width: number,
  period: Intl.DateTimeFormat,
): Pick<
  EventSchedulerConfig,
  | 'weekStartDate'
  | 'dateRange'
  | 'slotMinutes'
  | 'snapMinutes'
  | 'timelineColumnSize'
  | 'timelineHeaderRows'
> {
  const hourly = scale === 'day';
  const dateRange = getRange(anchor, scale);
  let columnSize = Math.max(59, Math.ceil(width / weekViewDays));
  if (hourly) {
    columnSize = 58;
  } else if (scale === 'month') {
    columnSize = monthLayout(dateRange, width).columnSize;
  }
  return {
    weekStartDate: anchor,
    dateRange,
    slotMinutes: hourly ? 60 : 1440,
    snapMinutes: hourly ? 60 : 1440,
    timelineColumnSize: columnSize,
    timelineHeaderRows: [
      {
        id: 'period',
        unit: hourly ? 'day' : 'month',
        formatter: ({ date }) => period.format(parseIsoDate(date)),
      },
      { id: 'date', unit: hourly ? 'time' : 'day' },
    ],
  };
}

export function monthLayout(
  dateRange: ReturnType<typeof getRange>,
  width: number,
) {
  const days = diffInCalendarDays(dateRange.start, dateRange.end) + 1;
  return { days, columnSize: Math.max(48, Math.floor(width / days)) };
}
