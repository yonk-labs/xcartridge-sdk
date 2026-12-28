// Declarative predicate language for `state`-kind mission goals. Deliberately self-contained, so
// this genre-agnostic package does not depend on a card catalog just to borrow one predicate type.

// Declarative conditions over metrics and flags.
export type Requirement =
  | { metric: string; gte?: number; lte?: number; eq?: number }
  | { flag: string }
  | { all: Requirement[] }
  | { any: Requirement[] }
  | { not: Requirement }

/** What the game knows right now: named numeric metrics + set flags/achievements. */
export type GateContext = { metrics?: Record<string, number>; flags?: string[] }

/** Returns true when the current metrics and flags satisfy the requirement. */
export const meetsRequirement = (req: Requirement, ctx: GateContext): boolean => {
  if ('all' in req) return req.all.every((r) => meetsRequirement(r, ctx))
  if ('any' in req) return req.any.some((r) => meetsRequirement(r, ctx))
  if ('not' in req) return !meetsRequirement(req.not, ctx)
  if ('flag' in req) return (ctx.flags ?? []).includes(req.flag)
  const v = ctx.metrics?.[req.metric]
  if (v === undefined) return false
  if (req.gte !== undefined && !(v >= req.gte)) return false
  if (req.lte !== undefined && !(v <= req.lte)) return false
  if (req.eq !== undefined && v !== req.eq) return false
  return true
}
