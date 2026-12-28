import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const casesUrl = new URL("./search-benchmark-cases.json", import.meta.url);
const usage = `Usage: node scripts/benchmark-search.mjs --base-url URL [--smoke] [--output FILE]

Runs 43 fixed MusicBrainz-ID or no-result cases twice, sequentially. --smoke selects five cases.
The default 4-second gap between requests stays below the production IP limit.
Options: --delay-ms N (minimum 4000 for a non-local URL), --timeout-ms N (default 20000).
The first pass may already be cached; only the second pass is a warm repeat.`;

function parseArgs(argv) {
  const options = { delayMs: 4_000, timeoutMs: 20_000, smoke: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help") return { help: true };
    if (arg === "--smoke") { options.smoke = true; continue; }
    if (!["--base-url", "--output", "--delay-ms", "--timeout-ms"].includes(arg) || !argv[i + 1]) {
      throw new Error(`Unknown or incomplete option: ${arg}`);
    }
    const value = argv[++i];
    if (arg === "--base-url") options.baseUrl = value;
    if (arg === "--output") options.output = value;
    if (arg === "--delay-ms") options.delayMs = Number(value);
    if (arg === "--timeout-ms") options.timeoutMs = Number(value);
  }
  if (!options.baseUrl) throw new Error("--base-url is required");
  const url = new URL(options.baseUrl);
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error("--base-url must be an HTTP(S) URL without credentials or query parameters");
  }
  if (!Number.isInteger(options.delayMs) || options.delayMs < 0 ||
      !Number.isInteger(options.timeoutMs) || options.timeoutMs < 1_000) {
    throw new Error("Invalid delay or timeout");
  }
  if (!["localhost", "127.0.0.1"].includes(url.hostname) && options.delayMs < 4_000) {
    throw new Error("Remote requests require at least 4000 ms between starts");
  }
  options.baseUrl = url.origin;
  return options;
}

function percentile(values, fraction) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return Math.round(sorted[Math.ceil(sorted.length * fraction) - 1]);
}

function summarize(rows) {
  const ok = rows.filter((row) => row.status === 200);
  const albumRows = ok.filter((row) => row.mode === "albums");
  const durations = ok.map((row) => row.durationMs);
  return {
    requests: rows.length,
    httpErrors: rows.filter((row) => row.status !== 200).length,
    expectationsPassed: rows.filter((row) => row.passed).length,
    clientP50Ms: percentile(durations, 0.5),
    clientP95Ms: percentile(durations, 0.95),
    serverP50Ms: percentile(ok.map((row) => row.serverMs).filter(Number.isFinite), 0.5),
    serverP95Ms: percentile(ok.map((row) => row.serverMs).filter(Number.isFinite), 0.95),
    partialResponses: ok.filter((row) => Boolean(row.partial)).length,
    duplicateIds: ok.reduce((sum, row) => sum + row.duplicateIds, 0),
    storedCoverUrls: albumRows.reduce((sum, row) => sum + row.coverUrls, 0),
    returnedAlbums: albumRows.reduce((sum, row) => sum + row.resultCount, 0),
  };
}

async function runCase(baseUrl, item, timeoutMs) {
  const endpoint = new URL("/api/albums/search", baseUrl);
  endpoint.searchParams.set("q", item.query);
  if (item.mode === "artists") endpoint.searchParams.set("mode", "artists");
  const start = performance.now();
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
    const payload = await response.json();
    const results = item.mode === "artists" ? payload.artists : payload.albums;
    const ids = Array.isArray(results)
      ? results.map((result) => item.mode === "artists" ? result.id : result.mbReleaseGroupId)
      : [];
    const ranks = Object.fromEntries(item.expectedIds.map((id) => [id, ids.indexOf(id) + 1]));
    const timing = response.headers.get("server-timing")?.match(/(?:^|,)\s*search;dur=([\d.]+)/i);
    return {
      query: item.query,
      mode: item.mode ?? "albums",
      status: response.status,
      durationMs: Math.round(performance.now() - start),
      serverMs: timing ? Number(timing[1]) : null,
      partial: payload.partial ?? null,
      resultCount: ids.length,
      duplicateIds: ids.length - new Set(ids).size,
      coverUrls: item.mode === "artists" ? 0 : (Array.isArray(results) ? results.filter((result) => Boolean(result.coverUrl)).length : 0),
      ranks,
      passed: response.ok && (!item.expectEmpty || ids.length === 0) &&
        item.expectedIds.every((id) => ranks[id] > 0 && ranks[id] <= item.maxRank),
      error: response.ok ? null : payload.error ?? `HTTP ${response.status}`,
    };
  } catch (error) {
    return { query: item.query, mode: item.mode ?? "albums", status: 0,
      durationMs: Math.round(performance.now() - start), serverMs: null, partial: null,
      resultCount: 0, duplicateIds: 0, coverUrls: 0, ranks: {}, passed: false,
      error: error instanceof Error ? error.name : "request_failed" };
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) { console.log(usage); return; }
  const allCases = JSON.parse(await readFile(casesUrl, "utf8"));
  const cases = options.smoke ? [allCases[0], allCases[1], allCases[6], allCases[11], allCases[14]] : allCases;
  let nextStart = 0;
  const passes = [];
  for (const name of ["first", "repeat"]) {
    const rows = [];
    for (const item of cases) {
      const waitMs = nextStart - Date.now();
      if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
      nextStart = Date.now() + options.delayMs;
      const result = await runCase(options.baseUrl, item, options.timeoutMs);
      rows.push(result);
      console.error(`${name.padEnd(6)} ${result.status} ${String(result.durationMs).padStart(5)}ms ${result.passed ? "pass" : "FAIL"} ${item.mode === "artists" ? "artist" : "album "} ${item.query}`);
    }
    passes.push({ name, summary: summarize(rows), rows });
  }
  const report = {
    measuredAt: new Date().toISOString(), baseUrl: options.baseUrl,
    caseCount: cases.length, gapMs: options.delayMs, timeoutMs: options.timeoutMs,
    notes: ["First pass may be prewarmed; repeat is warm only if the cache survived.",
      "Client timing includes network and JSON transfer, not browser paint or image loading.",
      "Stored cover URL count does not prove that the browser loaded the image.",
      "Cache-hit ratio is unavailable because the API does not expose a cache-hit signal."],
    passes,
  };
  const json = JSON.stringify(report, null, 2);
  if (options.output) await writeFile(resolve(options.output), `${json}\n`);
  console.log(json);
  if (passes.some((pass) => pass.summary.expectationsPassed !== cases.length)) process.exitCode = 1;
}

main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 2; });
