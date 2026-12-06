/** `Phone (optional)`. */
export function optionalLabel(label: string, isOptional?: boolean): string {
  return isOptional ? `${label} (optional)` : label
}

/** Astryx `status` prop for an error message, or undefined. */
export function fieldStatus(error: string | undefined): { type: 'error'; message: string } | undefined {
  return error ? { type: 'error', message: error } : undefined
}

/** After a failed submit, move focus to the first invalid control inside `root`. */
export function focusFirstInvalid(root: HTMLElement | null): void {
  root?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}
