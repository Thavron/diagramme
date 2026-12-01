import {
  afterNextRender,
  Component,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { NodeFields, parse, PlanNode } from '../plan';
import { PlanStore } from '../store';

// Dialog zum Anlegen eines Unterpunkts oder Bearbeiten/Löschen eines Punkts im Strukturplan
@Component({
  selector: 'app-node-dialog',
  templateUrl: './node-dialog.html',
})
export class NodeDialog {
  private readonly store = inject(PlanStore);
  private readonly injector = inject(Injector);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  readonly dlg = signal<{ code: string | null; parent: string | null; f: NodeFields } | null>(null);

  openAdd(parent: string | null) {
    this.open({ code: null, parent, f: { name: '', pkg: parent != null, after: [] } });
  }

  openEdit(code: string, { name, person, dur, pkg, after, min }: PlanNode) {
    this.open({ code, parent: null, f: { name, person, dur, pkg, after, min } });
  }

  private open(d: NonNullable<ReturnType<typeof this.dlg>>) {
    this.dlg.set(d);
    afterNextRender(() => this.dialog().nativeElement.showModal(), { injector: this.injector }); // erst wenn das Formular steht
  }

  close() {
    this.dialog().nativeElement.close();
  }

  save(form: HTMLFormElement) {
    const d = this.dlg(),
      fd = new FormData(form),
      get = (k: string) => String(fd.get(k) ?? '').trim();
    if (!d || !get('name')) return;
    const fields: NodeFields = {
      name: get('name'),
      person: get('person') || undefined,
      dur: get('dur') === '' ? undefined : Math.max(0, Math.round(+get('dur'))),
      pkg: fd.get('pkg') === 'on',
      after: get('after') ? parse('x | nach ' + get('after'))[0].after : [], // gleiche Schreibweise wie im Text
      min: d.f.min,
    };
    this.store.edit(
      d.code ? { kind: 'update', code: d.code, fields } : { kind: 'add', parent: d.parent, fields },
    );
  }

  remove() {
    const d = this.dlg();
    if (!d?.code || !confirm(`„${d.f.name}“ mit allen Unterpunkten löschen?`)) return;
    this.store.edit({ kind: 'remove', code: d.code });
    this.close();
  }
}
