/** Keep the pickup footprint in the same scrolling coordinate space as its event. */
export function bindMovementOrigin(grid: HTMLElement, signal: AbortSignal) {
  const doc = grid.ownerDocument;
  let origin: HTMLElement | undefined;

  function clear() {
    origin?.remove();
    origin = undefined;
  }

  grid.addEventListener(
    'pointerdown',
    (event) => {
      if (!event.isPrimary || event.button !== 0) {
        return;
      }
      clear();
      const target = event.target as HTMLElement;
      if (
        target.closest(
          '.project-timeline-card__more, .project-timeline-card__assign',
        )
      ) {
        return;
      }
      const shell = target.closest('.project-timeline-card');
      const card = shell?.querySelector('.event-scheduler-event__button');
      const row = shell?.closest('.rgRow');
      if (!card || !row) {
        return;
      }

      const box = card.getBoundingClientRect();
      const bounds = row.getBoundingClientRect();
      origin = doc.createElement('span');
      origin.className = 'project-timeline__origin';
      origin.setAttribute('aria-hidden', 'true');
      Object.assign(origin.style, {
        left: `${box.left - bounds.left}px`,
        top: `${box.top - bounds.top}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
      });
      row.append(origin);
    },
    { capture: true, signal },
  );

  doc.addEventListener('pointerup', clear, { capture: true, signal });
  doc.addEventListener('pointercancel', clear, { capture: true, signal });
  doc.defaultView?.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') {
        clear();
      }
    },
    { capture: true, signal },
  );
  doc.defaultView?.addEventListener('blur', clear, { signal });
  signal.addEventListener('abort', clear, { once: true });
}
