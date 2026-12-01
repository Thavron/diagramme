import { TestBed } from '@angular/core/testing';
import { PlanStore } from './store';

describe('PlanStore: Rückgängig/Wiederholen', () => {
  let store: PlanStore;
  const set = (t: string) => {
    store.text.set(t);
    TestBed.tick(); // Effekte laufen lassen
  };

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
    store = TestBed.inject(PlanStore);
    set('A');
  });
  afterEach(() => vi.useRealTimers());

  it('fasst schnelles Tippen zu einem Schritt zusammen und trennt nach einer Pause', () => {
    vi.advanceTimersByTime(1000);
    set('AB');
    set('ABC'); // schnell hintereinander
    vi.advanceTimersByTime(1000);
    set('ABCD');
    store.undo();
    TestBed.tick();
    expect(store.text()).toBe('ABC');
    store.undo();
    TestBed.tick();
    expect(store.text()).toBe('A');
    store.redo();
    TestBed.tick();
    expect(store.text()).toBe('ABC');
    expect(store.canRedo()).toBe(true);
  });

  it('macht Änderungen im Plan einzeln rückgängig und verwirft Wiederholen nach neuer Änderung', () => {
    set('P\n\tX');
    vi.advanceTimersByTime(1000);
    store.edit({ kind: 'update', code: '1.1', fields: { name: 'Y' } });
    TestBed.tick();
    store.edit({ kind: 'update', code: '1.1', fields: { name: 'Z' } }); // sofort danach, trotzdem eigener Schritt
    TestBed.tick();
    store.undo();
    TestBed.tick();
    expect(store.text()).toBe('P\n\tY');
    set('P\n\tQ');
    expect(store.canRedo()).toBe(false);
    store.undo();
    TestBed.tick();
    expect(store.text()).toBe('P\n\tY');
  });
});
