// Assign value tiers based on dataset-relative percentile of value scores
export function assignValueTier(index: number, allValueScores: number[]): string {
  const sorted = [...allValueScores].sort((a, b) => b - a); // descending
  const score = allValueScores[index];
  const rank = sorted.indexOf(score) / sorted.length; // 0 = top

  if (rank < 0.10) return "Platinum";
  if (rank < 0.30) return "Gold";
  if (rank < 0.70) return "Silver";
  return "Bronze";
}
