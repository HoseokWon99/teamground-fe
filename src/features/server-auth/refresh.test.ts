import { afterEach, expect, it, vi } from "vitest";
import { api } from "./api";
import { advanceRevision } from "./session-lock";

const denied = (status = 401, code = "AUTH_REQUIRED") =>
  Response.json({ error: { code } }, { status });
const csrf = () => Response.json({ data: { token: "test" } });
const success = () => new Response(null, { status: 204 });
afterEach(() => vi.unstubAllGlobals());

it("rotates once for parallel 401s, even if one arrives late", async () => {
  let release!: (response: Response) => void;
  const slow = new Promise<Response>((resolve) => { release = resolve; });
  const fetch = vi.fn()
    .mockResolvedValueOnce(denied()).mockResolvedValueOnce(denied())
    .mockReturnValueOnce(slow).mockResolvedValueOnce(csrf())
    .mockResolvedValueOnce(success()).mockImplementation(success);
  vi.stubGlobal("fetch", fetch);
  const [first, second, third] = ["/me", "/teamspaces", "/other"].map((p) => api(p));
  await Promise.all([first, second]);
  release(denied());
  await third;
  expect(fetch.mock.calls.map(([url]) => url).filter((url) => url.endsWith("/refresh"))).toHaveLength(1);
  expect(fetch.mock.calls[4][1]).toMatchObject({
    credentials: "include", method: "POST", headers: { "X-CSRF-TOKEN": "test" },
  });
  expect(fetch.mock.calls[4][1].body).toBeUndefined();
  expect(fetch).toHaveBeenCalledTimes(8);
});

it("repeats a mutation once with fresh CSRF and unchanged version and payload", async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(csrf()).mockResolvedValueOnce(denied())
    .mockResolvedValueOnce(csrf()).mockResolvedValueOnce(success())
    .mockResolvedValueOnce(Response.json({ data: { token: "new" } }))
    .mockResolvedValueOnce(denied());
  vi.stubGlobal("fetch", fetch);
  await expect(api("/me", { name: "test" }, { method: "PATCH", version: 0 })).rejects.toMatchObject({ status: 401 });
  expect(fetch).toHaveBeenCalledTimes(6);
  expect(fetch.mock.calls[5][1]).toMatchObject({
    method: "PATCH", body: '{"name":"test"}', headers: { "If-Match": '"0"', "X-CSRF-TOKEN": "new" },
  });
});

it.each([401, 404, 405, 403, 503])("handles refresh HTTP %s without replay", async (status) => {
  const fetch = vi.fn().mockResolvedValueOnce(denied())
    .mockResolvedValueOnce(csrf()).mockResolvedValueOnce(denied(status, "TEMPORARY_FAILURE"));
  vi.stubGlobal("fetch", fetch);
  await expect(api("/me")).rejects.toMatchObject({ status: [404, 405].includes(status) ? 401 : status });
  expect(fetch).toHaveBeenCalledTimes(3);
});

it.each(["/auth/email/login", "/auth/logout", "/auth/password/reset", "/auth/refresh", "/auth/csrf"])(
  "does not refresh %s", async (path) => {
    const fetch = vi.fn().mockResolvedValueOnce(denied());
    vi.stubGlobal("fetch", fetch);
    await expect(api(path)).rejects.toMatchObject({ status: 401 });
    expect(fetch).toHaveBeenCalledTimes(1);
  },
);

it("does not rotate after logout for a late request", async () => {
  let release!: (response: Response) => void;
  const fetch = vi.fn().mockReturnValueOnce(new Promise<Response>((resolve) => { release = resolve; }))
    .mockResolvedValueOnce(csrf()).mockResolvedValueOnce(success());
  vi.stubGlobal("fetch", fetch);
  const late = api("/me");
  await api("/auth/logout", {});
  release(denied());
  await expect(late).rejects.toMatchObject({ status: 401 });
  expect(fetch).toHaveBeenCalledTimes(3);
});

it("stops a replay when the account changes while waiting for CSRF", async () => {
  const fetch = vi.fn().mockResolvedValueOnce(csrf()).mockResolvedValueOnce(denied())
    .mockResolvedValueOnce(csrf()).mockResolvedValueOnce(success())
    .mockImplementationOnce(() => { advanceRevision(true); return csrf(); });
  vi.stubGlobal("fetch", fetch);
  await expect(api("/teamspaces", {})).rejects.toMatchObject({ status: 401 });
  expect(fetch).toHaveBeenCalledTimes(5);
});

it("distinguishes a server logout with deleted cookies from a proxy outage", async () => {
  const fetch = vi.fn()
    .mockResolvedValueOnce(csrf()).mockResolvedValueOnce(denied(503, "TEMPORARY_FAILURE"))
    .mockResolvedValueOnce(csrf()).mockResolvedValueOnce(new Response(null, { status: 503 }));
  vi.stubGlobal("fetch", fetch);
  await expect(api("/auth/logout", {})).rejects.toMatchObject({ code: "LOGOUT_UNAVAILABLE" });
  await expect(api("/auth/logout", {})).rejects.toMatchObject({ code: "SERVER_ERROR" });
  expect(fetch).toHaveBeenCalledTimes(4);
});

it("finishes rotation before signup can request a competing CSRF cookie", async () => {
  let release!: (response: Response) => void;
  const fetch = vi.fn().mockResolvedValueOnce(denied())
    .mockReturnValueOnce(new Promise<Response>((resolve) => { release = resolve; }))
    .mockResolvedValueOnce(denied())
    .mockResolvedValueOnce(csrf()).mockResolvedValueOnce(success());
  vi.stubGlobal("fetch", fetch);
  const restore = expect(api("/me")).rejects.toMatchObject({ status: 401 });
  await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2));
  const signup = api("/auth/email/signup", {});
  release(csrf());
  await Promise.all([restore, signup]);
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    "/api/v1/me", "/api/v1/auth/csrf", "/api/v1/auth/refresh",
    "/api/v1/auth/csrf", "/api/v1/auth/email/signup",
  ]);
});
