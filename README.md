<div align="center">

# PSP-Generator

**Projektstrukturplan und Gantt-Diagramm aus einfachem Text – direkt im Browser.**

[![Online öffnen](https://img.shields.io/badge/Online_%C3%B6ffnen-razavanni.github.io%2Fdiagramme-5b6cf0?style=for-the-badge)](https://razavanni.github.io/diagramme/)

[![Deploy](https://github.com/razavanni/diagramme/actions/workflows/pages.yml/badge.svg)](https://github.com/razavanni/diagramme/actions/workflows/pages.yml)
![Angular](https://img.shields.io/badge/Angular-21-dd0031?logo=angular&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)
[![Issues](https://img.shields.io/github/issues/razavanni/diagramme)](https://github.com/razavanni/diagramme/issues)

[Funktionen](#funktionen) · [So geht's](#so-gehts) · [Teilen](#per-link-teilen) · [Eingabe](#eingabe) · [JSON](#json-format) · [Entwicklung](#entwicklung) · [Feedback](#fragen--anmerkungen)

<img src="docs/gantt.png" alt="Gantt-Diagramm mit kritischem Pfad" width="900">

</div>

## Funktionen

<table>
<tr>
<td width="50%" valign="top">

### Projektstrukturplan
- PSP-Codes werden automatisch vergeben
- Ausrichtung **Oben → Unten** oder **Links → Rechts** – passt auch auf Hochformat-Seiten
- Arbeitspakete werden platzsparend untereinander gezeichnet
- **Direkt im Plan bearbeiten:** Text anklicken und ändern, mit **+** neue Unterpunkte anlegen, Kästen per Drag & Drop verschieben – Verweise wie `nach 1.2` werden automatisch angepasst
- Ein neu eingetragener **Verantwortlicher** gilt auch für die direkten Unterpunkte, die noch keinen haben

</td>
<td width="50%" valign="top">

### Gantt-Diagramm
- Termine aus Dauern und Vorgängern, inkl. `EE`, `AA`, `AE`
- **Kritischer Pfad** in Rot
- **Nur Werktage** – Wochenenden ausblenden
- **Kopf & Vorgänge fixieren** (Schalter) – beim Scrollen bleiben Datumszeile und linke Spalten stehen
- **Balken ziehen** zum Verschieben oder Verlängern – der Text passt sich an
- Pakete ohne Dauer: in der Zeile auf das **+** klicken, schon steht dort ein 1-Tages-Balken
- **Verantwortliche** neben den Balken per Klick direkt ändern (wie im Strukturplan)

</td>
</tr>
<tr>
<td valign="top">

### Teilen & Export
- **Link teilen:** ein Klick kopiert einen Link mit dem ganzen Plan – wer ihn öffnet, sieht genau diesen Plan
- Als Bild speichern (PNG)
- JSON exportieren (Download **und** Zwischenablage) und wieder importieren

</td>
<td valign="top">

### Sonst noch
- **Strg+Z / Strg+Y** – Rückgängig und Wiederholen für alle Änderungen (Text, Plan, Gantt)
- Hell- und Dunkelmodus nach Systemeinstellung
- Versionsnummer unten in der Seitenleiste; ist eine neue Version online, lädt die Seite von selbst neu (der Plan bleibt erhalten)
- Keine Anmeldung, nichts wird hochgeladen – alles bleibt im eigenen Browser

</td>
</tr>
</table>

<p align="center">
  <img src="docs/psp.png" alt="Projektstrukturplan von oben nach unten" width="49%">
  <img src="docs/psp-lr.png" alt="Projektstrukturplan von links nach rechts" width="49%">
</p>

## So geht's

1. **[Seite öffnen](https://razavanni.github.io/diagramme/)** – ein Beispielprojekt ist schon eingetragen.
2. **Links den Plan tippen** – eine Zeile pro Punkt, mit **Tab** eine Ebene tiefer.
3. **Oben umschalten** zwischen Strukturplan und Gantt-Diagramm.
4. **Als Bild speichern** und ins Dokument einfügen, per **Link teilen** an die Gruppe oder die Lehrkraft schicken – oder als JSON sichern, um später weiterzuarbeiten.

## Per Link teilen

**Link teilen** kopiert eine Adresse wie `https://razavanni.github.io/diagramme/#plan=jZPNa4NAEMX…` in die Zwischenablage.
Wer sie öffnet, bekommt den kompletten Plan inklusive Projektstart und Werktage-Einstellung.

> [!NOTE]
> Der Plan steckt komprimiert im Link selbst (hinter dem `#`). Dieser Teil wird vom Browser nie an einen Server geschickt – es wird nichts hochgeladen oder gespeichert.
> Hat der Empfänger schon einen eigenen Plan, fragt die Seite vorher, ob er ersetzt werden soll.

## Eingabe

```text
Projektleitung | Toni Teilzeit
	Analyse
		> Anforderungen aufnehmen | 3d
		> Lastenheft | 2d | nach 1.1.1
	Umsetzung | nach 1.1
		> Paket A | 5d
		> Paket B | 2d | nach 1.2.1 EE
		> Projektende | 0d | nach 1.2.1, 1.2.2
```

**Tab** = eine Ebene tiefer, **Shift+Tab** = höher (auch für mehrere markierte Zeilen). Weitere Angaben werden mit `|` getrennt, die Reihenfolge ist egal.

| Angabe | Schreibweise | Bedeutung |
|---|---|---|
| Arbeitspaket | `> Paket A` | `>` am Zeilenanfang – wird untereinander gezeichnet |
| Verantwortlicher | `\| Karl Klammer` | jeder Text, der keine andere Angabe ist |
| Dauer | `\| 5d` | in Tagen bzw. Werktagen · `0d` = Meilenstein |
| Vorgänger | `\| nach 1.1, 1.2.3` | startet, wenn diese fertig sind |
| Beziehung | `\| nach 1.1 EE` | `EE` gleich enden · `AA` gleich anfangen · `AE` enden, wenn der Vorgänger anfängt |
| Fester Start | `\| ab Tag 5` | startet genau an Tag 5 – entsteht auch beim Verschieben im Gantt |

> [!TIP]
> **Beispiel `EE`:** A dauert 3 Tage, B 2 Tage mit `nach 1.1 EE` → B startet an Tag 2, beide sind an Tag 3 fertig.

> [!NOTE]
> Ein Paket mit `ab Tag` darf auch **vor** seinem Vorgänger liegen. Es wird dann orange umrandet, damit der Konflikt sichtbar bleibt.

Der **kritische Pfad** sind alle Pakete, bei denen jede Verzögerung das Projektende verschiebt.

## JSON-Format

**JSON exportieren** lädt `project.json` herunter und legt denselben Inhalt zusätzlich in die Zwischenablage, z. B. zum direkten Einfügen in eine Nachricht.

<details>
<summary>Beispiel anzeigen</summary>

```json
{
  "projectStart": "2026-12-01",
  "workdaysOnly": false,
  "plan": [
    {
      "name": "Projektleitung",
      "person": "Toni Teilzeit",
      "children": [
        { "name": "Paket A", "package": true, "duration": 5, "startDay": 3, "after": ["1.1 EE"] }
      ]
    }
  ]
}
```

| Schlüssel | Typ | Bedeutung |
|---|---|---|
| `projectStart` | `"JJJJ-MM-TT"` | Projektstart |
| `workdaysOnly` | `boolean` | nur Werktage zählen |
| `name` | `string` | Pflichtfeld |
| `person` | `string` | Verantwortlicher |
| `package` | `boolean` | Arbeitspaket (`>`) |
| `duration` | `number` | Dauer in Tagen |
| `startDay` | `number` | fester Start (`ab Tag`) |
| `after` | `string[]` | Vorgänger, z. B. `"1.1 EE"` |
| `children` | `array` | Unterpunkte |

Leere Felder werden weggelassen. Ältere Exporte mit deutschen Schlüsseln (`dauer`, `nach`, `kinder`, …) lassen sich weiterhin importieren.

</details>

## Entwicklung

Angular 21 · Tailwind CSS 4 · Vitest

```bash
npm install
npm start        # Entwicklungsserver auf http://localhost:4200
npm test         # Unit-Tests
npm run build    # Build nach dist/diagramme/browser
```

| Datei | Inhalt |
|---|---|
| [`src/app/plan.ts`](src/app/plan.ts) | Logik ohne Angular: Parser, Terminplanung, kritischer Pfad, Kalender, Änderungen im Plan, JSON |
| [`src/app/share.ts`](src/app/share.ts) | Plan ↔ Teilen-Link (komprimiert, base64url) |
| [`src/app/store.ts`](src/app/store.ts) | `PlanStore`: gemeinsamer Zustand aller Komponenten, Speichern im Browser, Import, Teilen |
| [`src/app/app.ts`](src/app/app.ts) | Layout: Seitenleiste, Trennleiste, Zeichenfläche, PNG-Export |
| [`src/app/editor/`](src/app/editor) | Seitenleiste: Ansicht, Einstellungen, Texteingabe, Hilfe, Export/Import/Teilen |
| [`src/app/psp/`](src/app/psp) | Projektstrukturplan inkl. Bearbeiten und Drag & Drop |
| [`src/app/node-dialog/`](src/app/node-dialog) | Dialog zum Anlegen, Bearbeiten und Löschen eines Punkts |
| [`src/app/gantt/`](src/app/gantt) | Gantt-Diagramm inkl. Balken ziehen |
| `*.spec.ts` | Tests (Vitest) |
| [`src/styles.css`](src/styles.css) | Farbthema (hell/dunkel) |

Jeder Push auf `main` wird per [GitHub Action](.github/workflows/pages.yml) getestet, gebaut und auf GitHub Pages veröffentlicht. Die Versionsnummer ist `1.<Build-Nummer>` und steht zusätzlich in `version.json`; lokal heißt sie `dev` (dann kein Update-Check).

## Fragen & Anmerkungen

Fehler gefunden, eine Frage oder eine Idee? **[Einfach ein Issue aufmachen](https://github.com/razavanni/diagramme/issues/new)** – jede Rückmeldung hilft.
