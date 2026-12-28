import type { SupabaseClient } from "@supabase/supabase-js";

const MAX_SLOT_RESERVATION_ATTEMPTS = 3;
const MAX_MUSICBRAINZ_ATTEMPTS = 3;
const MUSICBRAINZ_REQUEST_TIMEOUT_MS = 8_000;

const sleep = (delayMs: number) => new Promise<void>((resolve) => setTimeout(resolve, delayMs));

function retryAfterTimestamp(response: Response): number | null {
  const retryAfter = response.headers.get("retry-after");
  if (!retryAfter) return null;

  const seconds = Number(retryAfter);
  if (Number.isFinite(seconds) && seconds >= 0) return Date.now() + seconds * 1000;

  const date = Date.parse(retryAfter);
  return Number.isFinite(date) ? date : null;
}

export function createRateLimitedMusicBrainzFetch(
  fetchImpl: typeof fetch,
  { supabase }: { supabase: SupabaseClient }
): typeof fetch {
  return async (input, init) => {
    let retryNotBefore: number | null = null;

    for (let requestAttempt = 0; requestAttempt < MAX_MUSICBRAINZ_ATTEMPTS; requestAttempt++) {
      if (retryNotBefore !== null) {
        const retryDelay = retryNotBefore - Date.now();
        if (retryDelay > 0) await sleep(retryDelay);
        retryNotBefore = null;
      }

      let slotTime: number | null = null;

      for (let slotAttempt = 0; slotAttempt < MAX_SLOT_RESERVATION_ATTEMPTS; slotAttempt++) {
        const { data: slot, error } = await supabase.rpc("reserve_musicbrainz_request_slot");
        if (!error && typeof slot === "string") {
          const parsedSlot = Date.parse(slot);
          if (Number.isFinite(parsedSlot)) {
            slotTime = parsedSlot;
            break;
          }
        }

        if (slotAttempt < MAX_SLOT_RESERVATION_ATTEMPTS - 1) {
          await sleep(200 * (slotAttempt + 1));
        }
      }

      if (slotTime === null) {
        throw new Error("Could not reserve a MusicBrainz request slot");
      }

      const delayMs = slotTime - Date.now();
      if (delayMs > 0) await sleep(delayMs);

      const timeoutSignal = AbortSignal.timeout(MUSICBRAINZ_REQUEST_TIMEOUT_MS);
      const signal = init?.signal ? AbortSignal.any([init.signal, timeoutSignal]) : timeoutSignal;
      let response: Response;
      try {
        response = await fetchImpl(input, { ...init, signal });
      } catch (error) {
        if (
          error instanceof Error &&
          error.name === "TimeoutError" &&
          requestAttempt < MAX_MUSICBRAINZ_ATTEMPTS - 1
        ) {
          retryNotBefore = Date.now() + Math.min(8_000, 1_000 * 2 ** requestAttempt);
          continue;
        }
        throw error;
      }
      const retryableStatus = response.status === 429 || response.status === 503;
      if (!retryableStatus || requestAttempt === MAX_MUSICBRAINZ_ATTEMPTS - 1) {
        return response;
      }

      const backoffMs = Math.min(8_000, 1_000 * 2 ** requestAttempt);
      const retryAfter = retryAfterTimestamp(response);
      retryNotBefore = Math.max(Date.now() + backoffMs, retryAfter ?? 0);
      console.warn("MusicBrainz request returned a retryable status", {
        status: response.status,
        attempt: requestAttempt + 1,
        retryAfter: response.headers.get("retry-after") ?? "none",
      });
      if (response.body) await response.body.cancel().catch(() => undefined);
    }

    throw new Error("MusicBrainz retries exhausted");
  };
}
