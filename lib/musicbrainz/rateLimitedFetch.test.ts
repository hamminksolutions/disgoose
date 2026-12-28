import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { createRateLimitedMusicBrainzFetch } from "./rateLimitedFetch";

describe("createRateLimitedMusicBrainzFetch", () => {
  it("reserves a shared slot before calling MusicBrainz", async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: new Date(Date.now() + 10).toISOString(),
      error: null,
    });
    const fetchImpl = vi.fn().mockResolvedValue(new Response("{}"));
    const supabase = { rpc } as unknown as SupabaseClient;
    const fetchMusicBrainz = createRateLimitedMusicBrainzFetch(fetchImpl, { supabase });

    await fetchMusicBrainz("https://musicbrainz.org/ws/2/artist/?fmt=json");

    expect(rpc).toHaveBeenCalledWith("reserve_musicbrainz_request_slot");
    expect(fetchImpl).toHaveBeenCalledOnce();
    expect(rpc.mock.invocationCallOrder[0]).toBeLessThan(fetchImpl.mock.invocationCallOrder[0]);
  });

  it("retries a transient slot reservation failure", async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({ data: null, error: new Error("database unavailable") })
      .mockResolvedValueOnce({ data: new Date().toISOString(), error: null });
    const fetchImpl = vi.fn().mockResolvedValue(new Response("{}"));
    const supabase = { rpc } as unknown as SupabaseClient;
    const fetchMusicBrainz = createRateLimitedMusicBrainzFetch(fetchImpl, { supabase });

    await fetchMusicBrainz("https://musicbrainz.org/ws/2/artist/?fmt=json");

    expect(rpc).toHaveBeenCalledTimes(2);
    expect(fetchImpl).toHaveBeenCalledOnce();
  });

  it("does not send the external request when all slot reservations fail", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: null, error: new Error("database unavailable") });
    const fetchImpl = vi.fn();
    const supabase = { rpc } as unknown as SupabaseClient;
    const fetchMusicBrainz = createRateLimitedMusicBrainzFetch(fetchImpl, { supabase });

    await expect(fetchMusicBrainz("https://musicbrainz.org/ws/2/artist/?fmt=json")).rejects.toThrow(
      "Could not reserve a MusicBrainz request slot"
    );
    expect(rpc).toHaveBeenCalledTimes(3);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("retries MusicBrainz 503 responses through a new shared slot", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: new Date().toISOString(), error: null });
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response("busy", { status: 503 }))
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));
    const supabase = { rpc } as unknown as SupabaseClient;
    const fetchMusicBrainz = createRateLimitedMusicBrainzFetch(fetchImpl, { supabase });

    const response = await fetchMusicBrainz("https://musicbrainz.org/ws/2/artist/?fmt=json");

    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(rpc.mock.invocationCallOrder[1]).toBeLessThan(fetchImpl.mock.invocationCallOrder[1]);
  });

  it("sets a timeout on every provider request and retries a timed-out request", async () => {
    const rpc = vi.fn().mockResolvedValue({ data: new Date().toISOString(), error: null });
    const fetchImpl = vi
      .fn()
      .mockRejectedValueOnce(new DOMException("request timed out", "TimeoutError"))
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));
    const supabase = { rpc } as unknown as SupabaseClient;
    const fetchMusicBrainz = createRateLimitedMusicBrainzFetch(fetchImpl, { supabase });

    const response = await fetchMusicBrainz("https://musicbrainz.org/ws/2/artist/?fmt=json");

    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(fetchImpl.mock.calls[0][1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it("honors Retry-After before reserving another MusicBrainz slot", async () => {
    const reservationTimes: number[] = [];
    const rpc = vi.fn().mockImplementation(async () => {
      reservationTimes.push(Date.now());
      return { data: new Date().toISOString(), error: null };
    });
    const retryAt = new Date(Date.now() + 50).toUTCString();
    const requestTimes: number[] = [];
    const fetchImpl = vi.fn(async () => {
      requestTimes.push(Date.now());
      return requestTimes.length === 1
        ? new Response("busy", { status: 503, headers: { "Retry-After": retryAt } })
        : new Response("{}", { status: 200 });
    });
    const supabase = { rpc } as unknown as SupabaseClient;
    const fetchMusicBrainz = createRateLimitedMusicBrainzFetch(fetchImpl, { supabase });

    const response = await fetchMusicBrainz("https://musicbrainz.org/ws/2/artist/?fmt=json");

    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(reservationTimes[1] - requestTimes[0]).toBeGreaterThanOrEqual(950);
  });
});
