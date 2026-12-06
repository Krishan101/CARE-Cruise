// Money math is done in integer cents. Inputs are DECIMAL(…,2) values.

/** Dollars → integer cents. */
export function toCents(n: number): number {
  const c = Math.round(n * 100)
  return c === 0 ? 0 : c
}

/** Integer cents → dollars (2 dp). */
export function fromCents(c: number): number {
  return c / 100
}
