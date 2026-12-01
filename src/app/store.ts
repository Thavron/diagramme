import { effect, Injectable, signal, untracked } from '@angular/core';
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

// Tasten in direkt bearbeitbarem Text (PSP-Kasten, Gantt): Enter = übernehmen, Esc = verwerfen
export function editKey(e: KeyboardEvent, old: string) {
  const el = e.target as HTMLElement;
  if (e.key === 'Escape') el.textContent = old;
  if (e.key === 'Enter' || e.key === 'Escape') {
    e.preventDefault();
    el.blur();
  }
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
  // Gantt: Datumszeile und linke Spalten beim Scrollen stehen lassen
  readonly pin = signal(load('psp-pin') === 'true');
  readonly width = signal(+(load('psp-editor-width') ?? 340) || 340);

  constructor() {
    effect(() => {
      save('psp-input', this.text());
      save('psp-start', this.start());
      save('psp-view', this.view());
      save('psp-orient', this.orient());
      save('psp-show', JSON.stringify(this.show()));
      save('psp-workdays', String(this.workdays()));
      save('psp-pin', String(this.pin()));
      save('psp-editor-width', String(this.width()));
    });
    effect(() => {
      const t = this.text();
      untracked(() => this.track(t));
    });
  }

  // ---------- Rückgängig / Wiederholen (nur der Plan-Text) ----------
  // Jede Änderung von `text` landet im Verlauf. Schnelle Folgeänderungen (Tippen, Balken ziehen)
  // werden zu einem Schritt zusammengefasst; Änderungen im Plan sind immer ein eigener Schritt.
  readonly canUndo = signal(false);
  readonly canRedo = signal(false);
  private past: string[] = [];
  private future: string[] = [];
  private last = this.text();
  private lastAt = 0;
  private stepBefore = false; // nächste Änderung beginnt sicher einen neuen Schritt
  private stepAfter = false; // und die danach auch
  private restoring = false;

  private track(t: string) {
    if (t === this.last) return;
    const now = Date.now();
    if (this.restoring) this.restoring = false;
    else {
      if (this.stepBefore || now - this.lastAt > 800) this.past.push(this.last);
      if (this.past.length > 200) this.past.shift();
      this.future = [];
    }
    this.lastAt = this.stepAfter ? 0 : now;
    this.stepBefore = this.stepAfter = false;
    this.last = t;
    this.canUndo.set(this.past.length > 0);
    this.canRedo.set(this.future.length > 0);
  }

  // Beginn eines Zieh-Vorgangs o. Ä.: alles bis zur nächsten Pause ist ein Schritt
  checkpoint() {
    this.stepBefore = true;
  }

  undo() {
    this.restore(this.past, this.future);
  }

  redo() {
    this.restore(this.future, this.past);
  }

  private restore(from: string[], to: string[]) {
    const t = from.pop();
    if (t === undefined) return;
    to.push(this.text());
    this.restoring = true;
    this.stepAfter = true; // danach Getipptes nicht an die wiederhergestellte Fassung anhängen
    this.text.set(t);
  }

  // Änderung aus dem Plan (Umbenennen, Anlegen, Verschieben …) – immer ein eigener Schritt
  edit(op: PlanOp) {
    try {
      const t = editPlan(this.text(), op);
      this.stepBefore = this.stepAfter = true;
      this.text.set(t);
    } catch (err) {
      alert((err as Error).message);
    }
  }

  // Direkt im Plan geänderter Text (contenteditable). Leerer Name wird verworfen, leerer Verantwortlicher entfernt.
  commitText(el: HTMLElement, code: string, key: 'name' | 'person', old: string) {
    const v = (el.textContent ?? '').trim();
    if (v === old) return;
    if (key === 'name' && !v) {
      el.textContent = old; // Name ist Pflicht
      return;
    }
    this.edit({ kind: 'update', code, fields: { [key]: v || undefined } });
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
