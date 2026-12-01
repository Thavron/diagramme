import { effect, Injectable, signal } from '@angular/core';
import { editPlan, parse, PlanOp, SAMPLE, toData, toText } from './plan';
import { decodeShare, encodeShare } from './share';

export type Show = { sum: boolean; ap: boolean; ms: boolean; person: boolean; crit: boolean };

const load = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const save = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {}
};
const loadShow = (): Partial<Show> => {
  try {
    return JSON.parse(load('psp-show') ?? '{}') || {};
  } catch {
    return {};
  }
};

export const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
  .toISOString()
  .slice(0, 10);

export function download(href: string, name: string) {
  const a = document.createElement('a');
  a.href = href;
  a.download = name;
  a.click();
}

// Gemeinsamer Zustand aller Komponenten; wird im Browser gespeichert (localStorage)
@Injectable({ providedIn: 'root' })
export class PlanStore {
  readonly text = signal(load('psp-input') ?? SAMPLE);
  readonly start = signal(load('psp-start') || today);
  readonly view = signal<'psp' | 'gantt'>(load('psp-view') === 'gantt' ? 'gantt' : 'psp');
  // Ausrichtung des Strukturplans: oben→unten oder links→rechts (passt besser auf Hochformat-Seiten)
  readonly orient = signal<'tb' | 'lr'>(load('psp-orient') === 'lr' ? 'lr' : 'tb');
  readonly show = signal<Show>({
    sum: true,
    ap: true,
    ms: true,
    person: true,
    crit: true,
    ...loadShow(),
  });
  // Dauern in Werktagen, Wochenenden verschwinden aus der Zeitachse
  readonly workdays = signal(load('psp-workdays') === 'true');
  readonly width = signal(+(load('psp-editor-width') ?? 340) || 340);

  constructor() {
    effect(() => {
      save('psp-input', this.text());
      save('psp-start', this.start());
      save('psp-view', this.view());
      save('psp-orient', this.orient());
      save('psp-show', JSON.stringify(this.show()));
      save('psp-workdays', String(this.workdays()));
      save('psp-editor-width', String(this.width()));
    });
  }

  // Änderung aus dem Plan (Umbenennen, Anlegen, Verschieben …)
  edit(op: PlanOp) {
    try {
      this.text.set(editPlan(this.text(), op));
    } catch (err) {
      alert((err as Error).message);
    }
  }

  // Inhalt für JSON-Export und Link
  data() {
    return {
      projectStart: this.start(),
      workdaysOnly: this.workdays(),
      plan: parse(this.text()).map(toData),
    };
  }

  // Übernimmt Daten aus Datei oder Link. Wirft bei ungültigem Inhalt; false = Nutzer hat abgebrochen.
  applyData(data: any, question: string): boolean {
    const text = toText(data?.plan); // prüft die Struktur
    const cur = this.text();
    if (cur.trim() && cur !== SAMPLE && cur !== text && !confirm(question)) return false;
    this.text.set(text);
    const start = data.projectStart ?? data.projektstart,
      workdays = data.workdaysOnly ?? data.nurWerktage; // alte Exporte: deutsch
    if (/^\d{4}-\d{2}-\d{2}$/.test(start)) this.start.set(start);
    if (typeof workdays === 'boolean') this.workdays.set(workdays);
    return true;
  }

  async shareUrl() {
    return location.origin + location.pathname + '#plan=' + (await encodeShare(this.data()));
  }

  // Beim Start: Plan aus einem geteilten Link übernehmen, danach den #-Teil wieder entfernen
  async openSharedLink() {
    const code = location.hash.match(/^#plan=(.+)$/)?.[1];
    if (!code) return;
    history.replaceState(null, '', location.pathname + location.search);
    try {
      this.applyData(
        await decodeShare(code),
        'Geteilten Plan öffnen? Deine aktuelle Eingabe wird dabei ersetzt.',
      );
    } catch {
      alert('Der geteilte Link ist ungültig oder unvollständig.');
    }
  }
}
