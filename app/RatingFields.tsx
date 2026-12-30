"use client";

import { useId, useState } from "react";
import type { ListenMethod } from "@/lib/ratings/upsertRating";
import { PHYSICAL_FORMATS, type PhysicalFormat } from "@/lib/ratings/physicalFormat";
import { LISTEN_METHODS } from "./ListenMethod";

const REVIEW_MAX_LENGTH = 2000;

function clampScore(value: number) {
  return Math.min(10, Math.max(1, Math.round(value * 10) / 10));
}

function parseScore(value: string): number | null {
  const normalized = value.trim().replace(",", ".");
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? clampScore(parsed) : null;
}

/**
 * Score/listen-method/owned/review editing block shared by the add (RateForm)
 * and edit (RatingModal) flows. The score input keeps its own display-text
 * state internally — only the committed `score` number crosses the prop
 * boundary — so callers can't reintroduce the controlled-input bug where
 * value={score.toFixed(1)} without a decoupled display state fights typing.
 */
export function RatingFields({
  score,
  onScoreChange,
  listenMethod,
  onListenMethodChange,
  ownedFormats,
  onOwnedFormatsChange,
  wantToOwnFormat,
  onWantToOwnFormatChange,
  reviewText,
  onReviewTextChange,
}: {
  score: number;
  onScoreChange: (score: number) => void;
  listenMethod: ListenMethod;
  onListenMethodChange: (listenMethod: ListenMethod) => void;
  ownedFormats: PhysicalFormat[];
  onOwnedFormatsChange: (formats: PhysicalFormat[]) => void;
  wantToOwnFormat: PhysicalFormat | null;
  onWantToOwnFormatChange: (format: PhysicalFormat | null) => void;
  reviewText: string;
  onReviewTextChange: (reviewText: string) => void;
}) {
  const [scoreText, setScoreText] = useState(score.toFixed(1));
  const scoreId = useId();

  function commitScore(next: number) {
    onScoreChange(next);
    setScoreText(next.toFixed(1));
  }

  return (
    <>
      <div className="flex flex-col gap-[8px]">
        <label htmlFor={scoreId} className="text-[13px] text-text-secondary">Score</label>
        <div className="flex items-center gap-[10px]">
          <button
            type="button"
            aria-label="Decrease score"
            onClick={() => commitScore(clampScore(score - 0.1))}
            className="h-[36px] w-[36px] rounded-md border border-border text-[16px] text-text-primary"
          >
            −
          </button>
          <input
            id={scoreId}
            type="text"
            inputMode="decimal"
            value={scoreText}
            onChange={(e) => {
              setScoreText(e.target.value);
              const parsed = parseScore(e.target.value);
              if (parsed !== null) onScoreChange(parsed);
            }}
            onBlur={(e) => commitScore(parseScore(e.currentTarget.value) ?? score)}
            className="w-[72px] rounded-md border border-border bg-canvas px-[10px] py-[8px] text-center text-[18px] font-bold text-text-primary"
          />
          <button
            type="button"
            aria-label="Increase score"
            onClick={() => commitScore(clampScore(score + 0.1))}
            className="h-[36px] w-[36px] rounded-md border border-border text-[16px] text-text-primary"
          >
            +
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-[8px]">
        <span className="text-[13px] text-text-secondary">Listen method</span>
        <div className="flex flex-wrap gap-[8px]">
          {LISTEN_METHODS.map((method) => (
            <button
              key={method.value}
              type="button"
              onClick={() => onListenMethodChange(method.value)}
              className={`rounded-full border px-[14px] py-[7px] text-[13px] ${
                listenMethod === method.value
                  ? "border-accent bg-accent text-canvas"
                  : "border-border text-text-secondary"
              }`}
            >
              {method.label}
            </button>
          ))}
        </div>
      </div>

      <fieldset className="flex flex-col gap-[8px]">
        <legend className="text-[13px] text-text-secondary">Owned formats</legend>
        <div className="flex flex-wrap gap-[8px]">
          {PHYSICAL_FORMATS.map((format) => {
            const checked = ownedFormats.includes(format.value);
            const toggleOwnedFormat = () => {
              const nextFormats = checked
                ? ownedFormats.filter((value) => value !== format.value)
                : [...ownedFormats, format.value];
              onOwnedFormatsChange(nextFormats);
              if (wantToOwnFormat && nextFormats.includes(wantToOwnFormat)) {
                onWantToOwnFormatChange(null);
              }
            };
            return (
              <button
                key={format.value}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={toggleOwnedFormat}
                className={`rounded-full border px-[12px] py-[6px] text-[13px] ${checked ? "border-accent-secondary bg-accent-secondary/16 text-accent-secondary" : "border-border text-text-secondary"}`}
              >
                {format.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <label className="flex flex-col gap-[8px] text-[13px] text-text-secondary">
        Want to own
        <select
          value={wantToOwnFormat ?? ""}
          onChange={(event) => onWantToOwnFormatChange((event.target.value || null) as PhysicalFormat | null)}
          className="rounded-md border border-border bg-canvas px-[12px] py-[9px] text-[14px] text-text-primary"
        >
          <option value="">Not on list</option>
          {PHYSICAL_FORMATS.map((format) => (
            <option key={format.value} value={format.value} disabled={ownedFormats.includes(format.value)}>
              {format.label}{ownedFormats.includes(format.value) ? " (owned)" : ""}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-[6px] text-[13px] text-text-secondary">
        Review (optional)
        <textarea
          value={reviewText}
          maxLength={REVIEW_MAX_LENGTH}
          onChange={(e) => onReviewTextChange(e.target.value)}
          rows={5}
          className="resize-none rounded-md border border-border bg-canvas px-[12px] py-[10px] text-[14px] text-text-primary outline-none focus:border-border-strong"
        />
        <span className="self-end text-[12px] text-text-muted">
          {reviewText.length}/{REVIEW_MAX_LENGTH}
        </span>
      </label>
    </>
  );
}
