export type SearchParamValue = string | string[] | undefined;

export function toParamValue(value: SearchParamValue): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}
