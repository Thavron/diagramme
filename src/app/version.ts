// Versionsnummer: wird beim Build per `ng build --define APP_VERSION="'1.42'"` eingesetzt (siehe
// .github/workflows/pages.yml), lokal "dev". Dieselbe Nummer steht online in version.json.
declare const APP_VERSION: string | undefined;
export const VERSION = typeof APP_VERSION === 'string' ? APP_VERSION : 'dev';

// gerade am Tippen oder im Dialog? Dann nicht mitten drin neu laden
const busy = () => {
  const a = document.activeElement as HTMLElement | null;
  return (
    !!document.querySelector('dialog[open]') ||
    (!!a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName)))
  );
};

// Prüft jede Minute und beim Zurückkehren zum Tab, ob eine neuere Version online ist, und lädt dann neu.
// Der Plan geht dabei nicht verloren, er liegt ohnehin im localStorage.
export function watchForUpdates() {
  if (VERSION === 'dev') return;
  const check = async () => {
    try {
      const res = await fetch('version.json', { cache: 'no-store' });
      const { version } = await res.json();
      // pro neuer Version höchstens einmal neu laden – falls ein Cache noch die alte Seite liefert, keine Endlosschleife
      if (
        !version ||
        version === VERSION ||
        sessionStorage.getItem('reloaded-for') === version ||
        busy()
      )
        return;
      sessionStorage.setItem('reloaded-for', version);
      location.reload();
    } catch {} // offline o. Ä.: beim nächsten Mal wieder versuchen
  };
  setInterval(check, 60_000);
  document.addEventListener(
    'visibilitychange',
    () => document.visibilityState === 'visible' && check(),
  );
}
