import {
  AfterViewInit,
  Component,
  ElementRef,
  NO_ERRORS_SCHEMA,
  OnDestroy,
  ViewChild,
  ViewEncapsulation,
} from '@angular/core';
import { RevoGrid } from '@revolist/angular-datagrid';
import { EventSchedulerPlugin } from '@revolist/scheduler';
import { createProjectTimeline } from './demo';

@Component({
  selector: 'scheduler-project-timeline',
  standalone: true,
  imports: [RevoGrid],
  schemas: [NO_ERRORS_SCHEMA],
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['./styles.scss', './cards.scss'],
  template: `
    <section class="project-timeline">
      <header #toolbar class="project-timeline__header"></header>
      <div class="project-timeline__schedule">
        <revo-grid
          #grid
          class="project-timeline__grid demo-preview-content-sized-grid"
          [hideAttribution]="true"
          theme="material"
          [plugins]="plugins"
          [columns]="model.columns"
          [source]="model.events"
          [eventScheduler]="model.config"
          [eventSchedulerResources]="model.resources"
        ></revo-grid>
      </div>
    </section>
  `,
})
export class ProjectTimelineComponent implements AfterViewInit, OnDestroy {
  @ViewChild('grid', { read: ElementRef })
  grid!: ElementRef<HTMLRevoGridElement>;
  @ViewChild('toolbar', { read: ElementRef })
  toolbar!: ElementRef<HTMLElement>;

  readonly model = createProjectTimeline();
  readonly plugins = [EventSchedulerPlugin];

  ngAfterViewInit() {
    this.model.connect(this.grid.nativeElement, this.toolbar.nativeElement);
  }

  ngOnDestroy() {
    this.model.destroy();
  }
}
