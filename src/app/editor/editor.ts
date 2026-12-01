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

  // Tab = eine Ebene tiefer, Shift+Tab = höher (auch für markierte Zeilen)
  onKey(e: KeyboardEvent) {
    if (e.key !== 'Tab') return;
    e.preventDefault();
    const ta = e.target as HTMLTextAreaElement;
    const v = ta.value,
      s = ta.selectionStart,
      en = ta.selectionEnd;
    const lineStart = v.lastIndexOf('\n', s - 1) + 1;
    if (e.shiftKey)
      ta.setRangeText(v.slice(lineStart, en).replace(/^\t/gm, ''), lineStart, en, 'select');
    else if (s === en) ta.setRangeText('\t', s, en, 'end');
    else ta.setRangeText(v.slice(lineStart, en).replace(/^/gm, '\t'), lineStart, en, 'select');
    this.store.text.set(ta.value);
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
