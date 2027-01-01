/** Review a fixed set of catch IDs. New catches never slip into an already-open sale. */
export function catchesForSale<T extends { id: string }>(catches: readonly T[], reviewedIds: readonly string[], actions: Readonly<Record<string, { mountCost: number | null }>> | undefined, includeTrophies: boolean): T[] {
  const ids = new Set(reviewedIds)
  return catches.filter((fish) => ids.has(fish.id) && (includeTrophies || actions?.[fish.id]?.mountCost == null))
}

/** What Sell catch sells before the player adds anything: every fish not held (D245) nor one that would improve the wall (D246). */
export function catchesToSell<T extends { id: string; held?: boolean }>(catches: readonly T[], actions: Readonly<Record<string, { mountCost: number | null }>> | undefined): T[] {
  return catchesForSale(catches.filter((fish) => !fish.held), catches.map((fish) => fish.id), actions, false)
}
