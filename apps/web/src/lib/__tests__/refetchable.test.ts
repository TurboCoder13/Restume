import { createRoot, createSignal, flush } from "solid-js";
import { createRefetchable, type Refetchable } from "../refetchable";

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason: unknown) => void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Let pending microtasks (awaits inside `refetch`) run. */
async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
  flush();
}

describe("createRefetchable", () => {
  let dispose: (() => void) | undefined;

  afterEach(() => {
    dispose?.();
    dispose = undefined;
  });

  function mount<T>(
    fetcher: () => Promise<T>,
    options?: Parameters<typeof createRefetchable<T>>[1],
  ): Refetchable<T> {
    return createRoot((d) => {
      dispose = d;
      return createRefetchable(fetcher, options);
    });
  }

  it("fetches once on mount and exposes the value", async () => {
    const fetcher = vi.fn().mockResolvedValue("first");
    const r = mount(fetcher);

    expect(r.loading()).toBe(true);
    expect(r.value()).toBeUndefined();

    await settle();

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(r.value()).toBe("first");
    expect(r.loading()).toBe(false);
    expect(r.error()).toBeUndefined();
  });

  it("keeps the newest result when an earlier fetch lands later", async () => {
    const slow = deferred<string>();
    const fast = deferred<string>();
    const fetcher = vi.fn().mockReturnValueOnce(slow.promise).mockReturnValueOnce(fast.promise);
    const r = mount(fetcher, { when: () => false });

    const first = r.refetch();
    const second = r.refetch();
    expect(fetcher).toHaveBeenCalledTimes(2);
    flush();
    expect(r.loading()).toBe(true);

    fast.resolve("newer");
    await second;
    expect(r.value()).toBe("newer");
    expect(r.loading()).toBe(false);

    slow.resolve("older");
    await first;
    await settle();
    expect(r.value()).toBe("newer");
    expect(r.loading()).toBe(false);
  });

  it("drops a stale error from an overlapped fetch", async () => {
    const slow = deferred<string>();
    const fast = deferred<string>();
    const fetcher = vi.fn().mockReturnValueOnce(slow.promise).mockReturnValueOnce(fast.promise);
    const r = mount(fetcher, { when: () => false });

    const first = r.refetch();
    const second = r.refetch();

    fast.resolve("ok");
    await second;
    slow.reject(new Error("stale failure"));
    await first;
    await settle();

    expect(r.value()).toBe("ok");
    expect(r.error()).toBeUndefined();
    expect(r.loading()).toBe(false);
  });

  it("stays loading while a newer fetch is still in flight", async () => {
    const slow = deferred<string>();
    const fast = deferred<string>();
    const fetcher = vi.fn().mockReturnValueOnce(fast.promise).mockReturnValueOnce(slow.promise);
    const r = mount(fetcher, { when: () => false });

    const first = r.refetch();
    const second = r.refetch();

    fast.resolve("superseded");
    await first;
    await settle();
    expect(r.loading()).toBe(true);
    expect(r.value()).toBeUndefined();

    slow.resolve("latest");
    await second;
    expect(r.value()).toBe("latest");
    expect(r.loading()).toBe(false);
  });

  it("reports a failure, keeps the previous value, and clears the error on retry", async () => {
    const failure = new Error("network down");
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce("cached")
      .mockRejectedValueOnce(failure)
      .mockResolvedValueOnce("recovered");
    const r = mount(fetcher);
    await settle();
    expect(r.value()).toBe("cached");

    await r.refetch();
    expect(r.error()).toBe(failure);
    expect(r.value()).toBe("cached");
    expect(r.loading()).toBe(false);

    await r.refetch();
    expect(r.error()).toBeUndefined();
    expect(r.value()).toBe("recovered");
    expect(r.loading()).toBe(false);
  });

  it("waits for `when`, then fetches exactly once even if it toggles", async () => {
    const fetcher = vi.fn().mockResolvedValue(42);
    const [ready, setReady] = createSignal(false);
    const r = mount(fetcher, { when: ready });

    await settle();
    expect(fetcher).not.toHaveBeenCalled();
    expect(r.loading()).toBe(false);

    setReady(true);
    flush();
    await settle();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(r.value()).toBe(42);

    setReady(false);
    flush();
    setReady(true);
    flush();
    await settle();
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("does not auto-fetch after `when` turns true if refetch already ran", async () => {
    const fetcher = vi.fn().mockResolvedValue("manual");
    const [ready, setReady] = createSignal(false);
    const r = mount(fetcher, { when: ready });

    await r.refetch();
    expect(fetcher).toHaveBeenCalledTimes(1);

    setReady(true);
    flush();
    await settle();
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(r.value()).toBe("manual");
  });

  it("mutate replaces the value locally without fetching", async () => {
    const fetcher = vi.fn<() => Promise<number[]>>().mockResolvedValue([1, 2]);
    const r = mount(fetcher);
    await settle();

    r.mutate((current) => [...(current ?? []), 3]);

    expect(r.value()).toEqual([1, 2, 3]);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
});
