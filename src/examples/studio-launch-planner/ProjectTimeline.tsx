import React, { useEffect, useMemo, useRef } from 'react';
import { RevoGrid } from '@revolist/react-datagrid';
import { EventSchedulerPlugin } from '@revolist/scheduler';
import { createProjectTimeline } from './demo';
import './styles.scss';
import './cards.scss';

export default function ProjectTimeline({
  isDark = false,
}: {
  rows?: unknown[];
  isDark?: boolean;
}) {
  const model = useMemo(() => createProjectTimeline(), []);
  const plugins = useMemo(() => [EventSchedulerPlugin], []);
  const grid = useRef<HTMLRevoGridElement>(null);
  const toolbar = useRef<HTMLElement>(null);
  useEffect(() => {
    if (grid.current && toolbar.current) {
      model.connect(grid.current, toolbar.current);
    }
    return model.destroy;
  }, [model]);

  return (
    <section className="project-timeline">
      <header ref={toolbar} className="project-timeline__header" />
      <div className="project-timeline__schedule">
        <RevoGrid
          ref={grid}
          className="project-timeline__grid demo-preview-content-sized-grid"
          hideAttribution
          theme={isDark ? 'darkMaterial' : 'material'}
          plugins={plugins}
          columns={model.columns}
          source={model.events}
          eventScheduler={model.config}
          eventSchedulerResources={model.resources}
        />
      </div>
    </section>
  );
}
