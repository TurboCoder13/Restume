import { type Accessor, createEffect, createSignal, onCleanup, untrack } from "solid-js";

export function useDebounce<T>(value: Accessor<T>, delay: number): Accessor<T> {
  // Seed once with the value at creation time: the debounced copy must not
  // follow `value` until the delay has passed, so the seed reads untracked.
  const [debouncedValue, setDebouncedValue] = createSignal<T>(() => untrack(value));

  createEffect(value, (currentValue) => {
    const timer = setTimeout(() => {
      setDebouncedValue(() => currentValue);
    }, delay);
    return () => clearTimeout(timer);
  });

  return debouncedValue;
}

export function useDebouncedCallback<T extends (...args: unknown[]) => void>(
  callback: T,
  delay: number,
): T {
  let timer: ReturnType<typeof setTimeout> | null = null;

  const debouncedFn = ((...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      callback(...args);
    }, delay);
  }) as T;

  onCleanup(() => {
    if (timer) clearTimeout(timer);
  });

  return debouncedFn;
}
