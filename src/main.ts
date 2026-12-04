import '../demo-host.scss';
import '@revolist/revogrid-pro/styles.css';
import '@revolist/scheduler/styles.css';

const framework =
  import.meta.env.MODE === 'development' ? 'ts' : import.meta.env.MODE;

async function bootstrap() {
  switch (framework) {
    case 'react': {
      const [{ createElement }, { createRoot }, { default: Demo }] =
        await Promise.all([
          import('react'),
          import('react-dom/client'),
          import('./scheduler.react'),
        ]);
      createRoot(document.querySelector('#app')!).render(createElement(Demo));
      break;
    }
    case 'vue': {
      const [{ createApp }, { default: Demo }] = await Promise.all([
        import('vue'),
        import('./scheduler.vue'),
      ]);
      createApp(Demo).mount('#app');
      break;
    }
    case 'angular': {
      // Keep native grid scroll promises outside Zone's rejection tracking.
      const { provideZonelessChangeDetection } = await import('@angular/core');
      await import('@angular/compiler');
      document.querySelector('#app')!.innerHTML =
        '<event-scheduler-shift-week-grid></event-scheduler-shift-week-grid>';
      const [
        { bootstrapApplication },
        { EventSchedulerShiftWeekGridComponent },
      ] = await Promise.all([
        import('@angular/platform-browser'),
        import('./scheduler.angular'),
      ]);
      await bootstrapApplication(EventSchedulerShiftWeekGridComponent, {
        providers: [provideZonelessChangeDetection()],
      });
      break;
    }
    default: {
      const { load } = await import('./scheduler');
      load('#app');
    }
  }
}

void bootstrap();
