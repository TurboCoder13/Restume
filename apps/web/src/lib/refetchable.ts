import { type Accessor, createEffect, createSignal, flush, onFlush } from "solid-js";

export interface Refetchable<T> {
  /** Latest settled value; `undefined` until the first fetch lands. */
  value: Accessor<T | undefined>;
  /** True while a fetch is in flight. The previous value stays readable. */
  loading: Accessor<boolean>;
  /** The error of the latest fetch, cleared by the next successful one. */
  error: Accessor<unknown>;
  /** Fetch again. Resolves once the result (or error) is readable. */
  refetch: () => Promise<void>;
  /** Replace the value locally without fetching. */
  mutate: (update: (current: T | undefined) => T | undefined) => void;
}

export interface RefetchableOptions {
  /**
   * Start fetching once this turns true (it latches; later falses do not
   * cancel). Omit to fetch as soon as the owner settles.
   */
  when?: Accessor<boolean>;
}

/**
 * Client-side fetch state with an explicit refetch: the Solid 1
 * `createResource` contract this app was written against.
 *
 * Solid 2 removed `createResource` in favour of async memos, which suspend
 * readers until the value lands and route errors to `<Errored>`. The app's
 * callers instead show their own spinners and error rows, keep stale rows
 * visible during a refetch, and `await refetch()` before reading the new list.
 * This keeps those semantics with plain signals.
 *
 * A newer fetch always wins: a slower earlier fetch that lands afterwards is
 * dropped. Must be created under an owner (a component or `createRoot`).
 */
export function createRefetchable<T>(
  fetcher: () => Promise<T>,
  options: RefetchableOptions = {},
): Refetchable<T> {
  const when = options.when ?? (() => true);
  const [value, setValue] = createSignal<T | undefined>(undefined);
  const [loading, setLoading] = createSignal(options.when === undefined);
  const [error, setError] = createSignal<unknown>(undefined);
  let latest = 0;
  let started = false;

  async function refetch(): Promise<void> {
    started = true;
    const token = ++latest;
    setLoading(true);
    try {
      const next = await fetcher();
      if (token !== latest) return;
      setValue(() => next);
      setError(undefined);
    } catch (e) {
      if (token !== latest) return;
      setError(() => e);
    } finally {
      if (token === latest) setLoading(false);
    }
    flush();
  }

  // Fetch right after the flush that saw `when` turn true, not inside the
  // effect callback: fetchers read app state (auth mode, for one) at call time.
  createEffect(when, (ready) => {
    if (!ready || started) return;
    started = true;
    setLoading(true);
    onFlush(() => {
      void refetch();
    });
  });

  return {
    value,
    loading,
    error,
    refetch,
    mutate(update) {
      setValue((current) => update(current));
      flush();
    },
  };
}
