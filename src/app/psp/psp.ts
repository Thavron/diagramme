import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { parse, PlanNode } from '../plan';
import { PlanStore } from '../store';
import { NodeDialog } from '../node-dialog/node-dialog';

// Baum für die Anzeige: Pakete (">" oder unter einem Paket) untereinander, Rest nebeneinander
interface TreeItem {
  n: PlanNode;
  code: string;
  level: number;
  vert: TreeItem[];
  horiz: TreeItem[];
  all: TreeItem[]; // alle Kinder in Eingabe-Reihenfolge (für Links→Rechts)
}

function tree(n: PlanNode, code: string, inVert: boolean): TreeItem {
  const kids = n.children.map((c, i) => ({
    v: inVert || c.pkg,
    it: tree(c, `${code}.${i + 1}`, inVert || c.pkg),
  }));
  return {
    n,
    code,
    level: code.split('.').length - 1,
    vert: kids.filter((k) => k.v).map((k) => k.it),
    horiz: kids.filter((k) => !k.v).map((k) => k.it),
    all: kids.map((k) => k.it),
  };
}

// Projektstrukturplan: Text anklicken = ändern, Kasten ziehen = verschieben, + / Stift = Dialog
@Component({
  selector: 'app-psp',
  imports: [NgTemplateOutlet, NodeDialog],
  templateUrl: './psp.html',
  host: { class: 'block' },
})
export class Psp {
  readonly store = inject(PlanStore);
  readonly dialog = viewChild.required(NodeDialog);
  readonly tree = computed(() =>
    parse(this.store.text()).map((n, i) => tree(n, `${i + 1}`, false)),
  );

  readonly editing = signal<string | null>(null); // Code des Kastens, dessen Text gerade bearbeitet wird
  readonly drag = signal<string | null>(null); // Code des gezogenen Kastens
  readonly drop = signal<{ code: string; where: 'before' | 'after' | 'into' } | null>(null);

  // Text im Kasten: Enter/Klick daneben = übernehmen, Esc = verwerfen
  commitInline(el: HTMLElement, it: TreeItem, key: 'name' | 'person') {
    this.editing.set(null);
    const v = (el.textContent ?? '').trim(),
      old = it.n[key] ?? '';
    if (v === old) return;
    if (key === 'name' && !v) {
      el.textContent = old; // Name ist Pflicht
      return;
    }
    this.store.edit({ kind: 'update', code: it.code, fields: { [key]: v || undefined } });
  }

  inlineKey(e: KeyboardEvent, old: string) {
    const el = e.target as HTMLElement;
    if (e.key === 'Escape') el.textContent = old;
    if (e.key === 'Enter' || e.key === 'Escape') {
      e.preventDefault();
      el.blur();
    }
  }

  // Kasten ziehen: Rand (25 %) = davor/dahinter einsortieren, Mitte = als Unterpunkt
  dragStart(e: DragEvent, code: string) {
    this.drag.set(code);
    e.dataTransfer!.effectAllowed = 'move';
    e.dataTransfer!.setData('text/plain', code);
  }

  dragOver(e: DragEvent, code: string, axis: 'x' | 'y') {
    const from = this.drag();
    if (!from || code === from || code.startsWith(from + '.')) return; // nicht in sich selbst
    e.preventDefault();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const t = axis === 'x' ? (e.clientX - r.left) / r.width : (e.clientY - r.top) / r.height;
    const where = t < 0.25 ? 'before' : t > 0.75 ? 'after' : 'into';
    const d = this.drop();
    if (d?.code !== code || d.where !== where) this.drop.set({ code, where });
  }

  dropOn(e: DragEvent) {
    e.preventDefault();
    const d = this.drop(),
      from = this.drag();
    if (d && from) this.store.edit({ kind: 'move', code: from, target: d.code, where: d.where });
    this.dragEnd();
  }

  dragEnd() {
    this.drag.set(null);
    this.drop.set(null);
  }

  // Markierung, wo der gezogene Kasten landen würde
  dropCls(code: string, axis: 'x' | 'y') {
    const d = this.drop();
    if (d?.code !== code) return 'shadow-sm';
    if (d.where === 'into') return 'ring-2 ring-accent ring-offset-2 ring-offset-canvas';
    return {
      xbefore: 'shadow-[-6px_0_0_0_var(--color-accent)]',
      xafter: 'shadow-[6px_0_0_0_var(--color-accent)]',
      ybefore: 'shadow-[0_-6px_0_0_var(--color-accent)]',
      yafter: 'shadow-[0_6px_0_0_var(--color-accent)]',
    }[axis + d.where];
  }
}
