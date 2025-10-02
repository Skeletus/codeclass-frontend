export function throttle<T extends (...args: any[]) => void>(fn: T, ms: number) {
  let last = 0;
  let pending: any = null;
  return (...args: Parameters<T>) => {
    const now = Date.now();
    const remaining = ms - (now - last);
    if (remaining <= 0) {
      last = now;
      fn(...args);
    } else {
      if (pending) clearTimeout(pending);
      pending = setTimeout(() => {
        last = Date.now();
        fn(...args);
        pending = null;
      }, remaining);
    }
  };
}
