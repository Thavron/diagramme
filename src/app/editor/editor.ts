import { Component, inject, output, signal } from '@angular/core';
import { download, PlanStore, Show } from '../store';
import { VERSION } from '../version';

// Seitenleiste: Ansicht, Einstellungen, Texteingabe, Hilfe, Export/Import/Teilen
@Component({
  selector: 'app-editor',
  templateUrl: './editor.html',
  host: {
    class:
      'flex min-w-[240px] max-w-[85vw] shrink-0 flex-col gap-4 overflow-auto border-r border-border bg-panel p-4',
    '[style.width.px]': 'store.width()',
  },
})
export class Editor {
  readonly store = inject(PlanStore);
  readonly saveImage = output(); // PNG braucht die Zeichenfläche, die liegt in App
  readonly note = signal(''); // kurze Rückmeldung unter den Knöpfen
  readonly version = VERSION;
  readonly showOpts: [keyof Show, string][] = [
    ['sum', 'Sammelbalken'],
    ['ap', 'Arbeitspakete'],
    ['ms', 'Meilensteine'],
    ['person', 'Verantwortliche'],
    ['crit', 'Kritischer Pfad'],
  ];

  toggle(k: keyof Show, on: boolean) {
    this.store.show.update((s) => ({ ...s, [k]: on }));
  }

  onKey(e: KeyboardEvent) {
    const ta = e.target as HTMLTextAreaElement;
    const { value, selectionStart: s, selectionEnd: en } = ta;
    const mod = e.ctrlKey || e.metaKey;
    const key = e.key.toLowerCase();
    const INDENT = '\t'; // eine Ebene = ein Tab (oder 4 Leerzeichen), siehe parse() in plan.ts

    // Strg+X / Strg+C ohne Markierung: ganze Zeile
    if (mod && !e.shiftKey && (key === 'x' || key === 'c') && s === en) {
      const [ls, le] = this.fullLine(value, s);
      navigator.clipboard.writeText(value.slice(ls, le));
      if (key === 'x') {
        e.preventDefault();
        this.replace(ta, ls, le, '');
      }
      return;
    }

    // Strg+D: Zeile(n) duplizieren
    if (mod && !e.shiftKey && !e.altKey && e.code === 'KeyD') {
      e.preventDefault();
      const [ls, le] = this.lineRange(value, s, en);
      this.replace(ta, le, le, '\n' + value.slice(ls, le));
      return;
    }

    // Alt+Shift+↓ / ↑: Zeile(n) duplizieren
    if (e.altKey && e.shiftKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault();
      const [ls, le] = this.lineRange(value, s, en);
      const block = value.slice(ls, le);
      if (e.key === 'ArrowDown') {
        this.replace(ta, le, le, '\n' + block);
      } else {
        this.replace(ta, ls, ls, block + '\n');
        ta.setSelectionRange(s, en);
      }
      return;
    }

    // Alt+↑ / ↓: Zeile(n) verschieben
    if (e.altKey && !mod && !e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault();
      const [ls, le] = this.lineRange(value, s, en);
      const block = value.slice(ls, le);
      if (e.key === 'ArrowUp') {
        if (ls === 0) return;
        const ps = value.lastIndexOf('\n', ls - 2) + 1;
        const prev = value.slice(ps, ls - 1);
        this.replace(ta, ps, le, block + '\n' + prev);
        ta.setSelectionRange(s - (ls - ps), en - (ls - ps));
      } else {
        if (le === value.length) return;
        let ne = value.indexOf('\n', le + 1);
        if (ne === -1) ne = value.length;
        const next = value.slice(le + 1, ne);
        this.replace(ta, ls, ne, next + '\n' + block);
        ta.setSelectionRange(s + next.length + 1, en + next.length + 1);
      }
      return;
    }

    // Enter: Einrückung der Zeile übernehmen
    if (e.key === 'Enter' && !mod && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      const ls = value.lastIndexOf('\n', s - 1) + 1;
      const indent = /^[ \t]*/.exec(value.slice(ls, s))![0];
      this.replace(ta, s, en, '\n' + indent);
      return;
    }

    // Tab / Shift+Tab: ein-/ausrücken (auch mehrere Zeilen)
    if (e.key === 'Tab' && !mod && !e.altKey) {
      e.preventDefault();
      if (s === en && !e.shiftKey) {
        this.replace(ta, s, en, INDENT);
        return;
      }
      const [ls, le] = this.lineRange(value, s, en);
      const lines = value.slice(ls, le).split('\n');
      const out = e.shiftKey
        ? lines.map((l) => l.replace(/^(\t| {1,4})/, ''))
        : lines.map((l) => (l ? INDENT + l : l));
      const text = out.join('\n');
      this.replace(ta, ls, le, text);
      if (s === en) {
        const caret = Math.max(ls, s + text.length - (le - ls));
        ta.setSelectionRange(caret, caret);
      } else {
        ta.setSelectionRange(ls, ls + text.length);
      }
    }
  }

  /** Zeilenbereich der Markierung ohne abschließendes \n */
  private lineRange(v: string, s: number, e: number): [number, number] {
    const end = e > s && v[e - 1] === '\n' ? e - 1 : e;
    const ls = v.lastIndexOf('\n', s - 1) + 1;
    const le = v.indexOf('\n', end);
    return [ls, le === -1 ? v.length : le];
  }

  /** Ganze Zeile inkl. Zeilenumbruch (für Ausschneiden/Löschen) */
  private fullLine(v: string, pos: number): [number, number] {
    let ls = v.lastIndexOf('\n', pos - 1) + 1;
    let le = v.indexOf('\n', pos);
    if (le === -1) {
      le = v.length;
      if (ls > 0) ls -= 1; // letzte Zeile: Umbruch davor mitnehmen
    } else {
      le += 1;
    }
    return [ls, le];
  }

  /** Text ersetzen, ohne Undo zu zerstören; löst das input-Event aus */
  private replace(ta: HTMLTextAreaElement, from: number, to: number, text: string) {
    ta.focus();
    ta.setSelectionRange(from, to);
    const ok = text
      ? document.execCommand('insertText', false, text)
      : document.execCommand('delete');
    if (!ok) {
      ta.setRangeText(text, from, to, 'end');
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  // JSON herunterladen und zusätzlich in die Zwischenablage legen
  async exportJson() {
    const json = JSON.stringify(this.store.data(), null, 2);
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    download(url, 'project.json');
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    await this.copy(
      json,
      'project.json heruntergeladen und in die Zwischenablage kopiert',
      'project.json heruntergeladen',
    );
  }

  async importJson(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = ''; // gleiche Datei nochmal wählbar
    if (!file) return;
    try {
      this.store.applyData(
        JSON.parse(await file.text()),
        'Die aktuelle Eingabe wird durch die importierte Datei ersetzt. Fortfahren?',
      );
    } catch (err) {
      alert('Import fehlgeschlagen: ' + (err as Error).message);
    }
  }

  async share() {
    const url = await this.store.shareUrl();
    if (!(await this.copy(url, 'Link kopiert – einfach einfügen und verschicken')))
      prompt('Diesen Link kopieren und verschicken:', url);
  }

  // true = kopiert; Zwischenablage kann z. B. ohne HTTPS oder ohne Erlaubnis gesperrt sein
  private async copy(text: string, ok: string, fail = '') {
    try {
      await navigator.clipboard.writeText(text);
      this.flash(ok);
      return true;
    } catch {
      if (fail) this.flash(fail);
      return false;
    }
  }

  private flash(msg: string) {
    this.note.set(msg);
    setTimeout(() => this.note() === msg && this.note.set(''), 3000);
  }
}
