export const PLANS = {
  free: { name:"Free", monthlyCredits:30, messagesPerDay:20 },
  pro: { name:"Pro", monthlyCredits:1200, messagesPerDay:500 },
  ultra: { name:"Ultra", monthlyCredits:4000, messagesPerDay:2000 }
} as const;
export type Plan = keyof typeof PLANS;
export function normalizePlan(value: string | null | undefined): Plan {
  return value === "pro" || value === "ultra" ? value : "free";
}