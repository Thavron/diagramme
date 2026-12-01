import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { toPng } from 'html-to-image';
import { download, PlanStore } from './store';
import { Editor } from './editor/editor';
import { Psp } from './psp/psp';
import { Gantt } from './gantt/gantt';

// Layout: Seitenleiste | Trennleiste | Zeichenfläche (Strukturplan oder Gantt)
@Component({
  selector: 'app-root',
  imports: [Editor, Psp, Gantt],
  templateUrl: './app.html',
})
export class App {
  readonly store = inject(PlanStore);
  readonly dragging = signal(false);
  private readonly out = viewChild.required<ElementRef<HTMLElement>>('out');

  constructor() {
    this.store.openSharedLink();
    // Link in einen Tab eingefügt, in dem die App schon offen ist: dann ändert sich nur der #-Teil
    window.addEventListener('hashchange', () => this.store.openSharedLink());
  }

  // Trennleiste: Eingabebereich per Ziehen breiter/schmaler machen (min/max-width begrenzt per CSS)
  startDrag(e: MouseEvent) {
    e.preventDefault(); // kein Text markieren beim Ziehen
    this.dragging.set(true);
    const move = (ev: MouseEvent) => this.store.width.set(Math.round(ev.clientX));
    window.addEventListener('mousemove', move);
    window.addEventListener(
      'mouseup',
      () => {
        window.removeEventListener('mousemove', move);
        this.dragging.set(false);
      },
      { once: true },
    );
  }

  // ganze Zeichnung (auch den weggescrollten Teil) als PNG herunterladen
  async saveImage() {
    const out = this.out().nativeElement,
      el = out.querySelector<HTMLElement>('[data-export]')!;
    try {
      const url = await toPng(el, {
        pixelRatio: 2,
        backgroundColor: getComputedStyle(out).backgroundColor,
        width: el.scrollWidth,
        height: el.scrollHeight,
        filter: (node) => !(node as HTMLElement).classList?.contains('no-export'),
      });
      download(url, this.store.view() === 'gantt' ? 'gantt.png' : 'projektstrukturplan.png');
    } catch (err) {
      alert('Bild konnte nicht erstellt werden: ' + err);
    }
  }
}
