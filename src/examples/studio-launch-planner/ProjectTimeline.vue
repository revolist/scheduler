<template>
  <section class="project-timeline">
    <header ref="toolbar" class="project-timeline__header"></header>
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
        @aftergridinit="connect"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, useTemplateRef } from 'vue';
import RevoGrid from '@revolist/vue3-datagrid';
import { EventSchedulerPlugin } from '@revolist/scheduler';
import { createProjectTimeline } from './demo';
import './styles.scss';
import './cards.scss';

const model = createProjectTimeline();
const plugins = [EventSchedulerPlugin];
const events = ref(model.events);
const toolbar = useTemplateRef<HTMLElement>('toolbar');
let mounted = true;

async function connect(event: Event) {
  const grid = event.target as HTMLRevoGridElement;
  await nextTick();
  if (mounted && toolbar.value) {
    model.connect(grid, toolbar.value);
  }
}

onBeforeUnmount(() => {
  mounted = false;
  model.destroy();
});
</script>
