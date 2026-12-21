// Only coordination counters cross tabs. Cookies remain entirely browser-managed.
const key = "teamground.sessionRevision";
let memory = "0:0";
let queue = Promise.resolve();

export function revision() {
  try {
    return localStorage.getItem(key) ?? memory;
  } catch {
    return memory;
  }
}

export function sameSession(before: string) {
  return before.split(":")[0] === revision().split(":")[0];
}

export function advanceRevision(newSession: boolean) {
  const [session, rotation] = revision().split(":").map(Number);
  memory = newSession ? `${session + 1}:0` : `${session}:${rotation + 1}`;
  try {
    localStorage.setItem(key, memory);
  } catch {
    // Storage disabled. Keep coordinating requests in this document.
  }
}

export function exclusive<T>(work: () => Promise<T>): Promise<T> {
  if (globalThis.navigator?.locks) {
    return navigator.locks.request(key, async () => {
      try {
        return await work();
      } finally {
        // Firefox commits localStorage snapshots at the task boundary.
        // Publish the revision before another tab acquires this lock.
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }
    });
  }
  const result = queue.then(work);
  queue = result.then(() => {}, () => {});
  return result;
}

export function watchSessionChange(clear: () => void) {
  const changed = (event: StorageEvent) => {
    if (event.key === key && !sameSession(event.oldValue ?? "0:0")) clear();
  };
  window.addEventListener("storage", changed);
  return () => window.removeEventListener("storage", changed);
}

// Google changes cookies through a full-page redirect outside the fetch client.
const googleKey = "teamground.googleLoginPending";
export function startGoogleLogin() {
  try {
    sessionStorage.setItem(googleKey, "1");
  } catch {
    advanceRevision(true);
  }
}

export function finishGoogleLogin() {
  try {
    if (!sessionStorage.getItem(googleKey)) return;
    sessionStorage.removeItem(googleKey);
    advanceRevision(true);
  } catch {
    // The login still works when browser storage is disabled.
  }
}
