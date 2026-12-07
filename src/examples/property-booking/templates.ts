import { renderControl } from '@revolist/ui';
import { commonColors } from '@revolist/ui/color-palette/common-palettes';
import type { EventSchedulerConfig } from '@revolist/scheduler';
import {
  diffInCalendarDays,
  formatIsoDateInTimeZone,
  parseIsoDate,
} from '@revolist/revogrid-pro';
import { bookingColors, bookingTimeZone, guestLabel } from './data';
import { propertyPhotos } from './photos';
import { bookingIcons, bookingGridIcon } from './icons';

function bookingPeriod(startDateTime: string, endDateTime: string) {
  const from = formatIsoDateInTimeZone(
    parseIsoDate(startDateTime),
    bookingTimeZone,
  );
  const to = formatIsoDateInTimeZone(
    parseIsoDate(endDateTime),
    bookingTimeZone,
  );
  const nights = diffInCalendarDays(from, to);
  const duration = `${nights} ${nights === 1 ? 'night' : 'nights'}`;
  return { from, to, duration };
}

/** Cell and event appearance, shared by all four frameworks. */
export function createBookingTemplates(
  selectedIds: readonly string[],
  toggleProperty: (id: string, checked: boolean) => void,
): EventSchedulerConfig['customization'] {
  return {
    cells: {
      resourceTemplate: (h, { resource }) =>
        resource
          ? h('span', { class: 'property-booking-resource' }, [
              renderControl(h, 'input', {
                type: 'checkbox',
                checked: selectedIds.includes(String(resource.id)),
                'aria-label': `Include ${resource.name} in totals`,
                // Selecting totals must not begin a grid selection or drag.
                onPointerDown: (event: Event) => event.stopPropagation(),
                onClick: (event: Event) => event.stopPropagation(),
                onChange: (event: Event) =>
                  toggleProperty(
                    String(resource.id),
                    (event.target as HTMLInputElement).checked,
                  ),
              }),
              h('img', {
                class: 'property-booking-resource__photo',
                src: propertyPhotos[String(resource.id)],
                alt: '',
                width: 40,
                height: 40,
                decoding: 'async',
                draggable: false,
              }),
              h('span', { class: 'property-booking-resource__body' }, [
                h('strong', {}, resource.name),
                h(
                  'span',
                  {},
                  `${resource.role} · Sleeps ${resource.metadata?.sleeps}`,
                ),
                h(
                  'small',
                  {
                    class: `property-booking-housekeeping property-booking-housekeeping--${String(resource.metadata?.housekeeping).toLowerCase()}`,
                  },
                  String(resource.metadata?.housekeeping),
                ),
              ]),
            ])
          : null,
    },
    events: {
      properties: ({ event }) => ({
        style: {
          '--event-scheduler-event-color':
            event.color ?? bookingColors[event.status ?? 'Confirmed'],
          '--event-scheduler-event-track-bg':
            event.color ?? bookingColors[event.status ?? 'Confirmed'],
          '--event-scheduler-event-text':
            event.status === 'New' || event.status === 'Arrived'
              ? commonColors.hex171717
              : commonColors.white,
        },
      }),
      content: (h, { event }) => {
        const { duration } = bookingPeriod(
          event.startDateTime,
          event.endDateTime,
        );
        return h('span', { class: 'property-booking-event' }, [
          h('span', { class: 'property-booking-event__details' }, [
            h('strong', {}, event.title),
            h('small', {}, duration),
          ]),
          h('span', { class: 'property-booking-event__meta' }, [
            ...(event.metadata?.payment === 'Paid'
              ? [
                  h(
                    'span',
                    {
                      class: 'property-booking-paid',
                      title: 'Paid',
                      'aria-label': 'Paid',
                    },
                    bookingGridIcon(h, bookingIcons.paid, 12),
                  ),
                ]
              : []),
            h(
              'span',
              {
                class: 'property-booking-event__guests',
                title: guestLabel(event.metadata?.guests),
                'aria-label': guestLabel(event.metadata?.guests),
              },
              [
                bookingGridIcon(h, bookingIcons.users, 12),
                String(event.metadata?.guests ?? 0),
              ],
            ),
          ]),
        ]);
      },
      tooltip: ({ event, resource }) => {
        const { from, to, duration } = bookingPeriod(
          event.startDateTime,
          event.endDateTime,
        );
        return `${event.title} · ${guestLabel(event.metadata?.guests)} · ${resource?.name} · ${from} → ${to} · ${duration} · ${event.status} · ${event.metadata?.payment ?? 'Unpaid'}`;
      },
    },
  };
}
