export const PHYSICAL_FORMATS = [
  { value: "vinyl", label: "Vinyl" },
  { value: "cd", label: "CD" },
  { value: "other", label: "Other" },
] as const;

export type PhysicalFormat = (typeof PHYSICAL_FORMATS)[number]["value"];

export function isPhysicalFormat(value: unknown): value is PhysicalFormat {
  return PHYSICAL_FORMATS.some((format) => format.value === value);
}

export function physicalFormatLabel(value: PhysicalFormat): string {
  return PHYSICAL_FORMATS.find((format) => format.value === value)!.label;
}

export function normalizePhysicalFormats(formats: readonly PhysicalFormat[]): PhysicalFormat[] {
  return PHYSICAL_FORMATS.map(({ value }) => value).filter((value) => formats.includes(value));
}
