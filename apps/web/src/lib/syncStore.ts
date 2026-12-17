import { createStore, flush, type NoFn, type Store } from "solid-js";

/** Draft writer for a {@link createSyncStore} store. */
export type SyncStoreWriter<T> = (update: (draft: T) => void) => void;

/**
 * A Solid store whose writes are visible to the very next read.
 *
 * Solid 2 batches writes until the next microtask, so a read straight after a
 * setter returns the old value. The app's stores are imperative modules:
 * their actions write and then read back (undo history, autosave, callers that
 * check `store.isDirty` after an action), as they could under Solid 1's
 * synchronous writes. The writer applies the draft update and calls `flush()`
 * to keep that contract.
 *
 * Call the writer (that is, the store's actions) from event handlers, timers
 * and async continuations. `flush()` cannot run while a flush is in progress:
 * from an effect callback or an `onSettled` body, wrap the action in
 * `onFlush(() => ...)` so it runs right after that flush. Inside a component
 * body or computation the write itself throws; that is never a place for
 * app-state writes in Solid 2.
 */
export function createSyncStore<T extends object>(
  initial: NoFn<T>,
): [Store<T>, SyncStoreWriter<T>] {
  const [state, setState] = createStore<T>(initial);
  const write: SyncStoreWriter<T> = (update) => {
    setState((draft) => {
      update(draft as T);
    });
    flush();
  };
  return [state, write];
}
