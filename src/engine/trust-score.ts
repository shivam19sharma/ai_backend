import { VerificationResult } from "./types"

export function calculateTrustScore(checks: VerificationResult["checks"]): { score: number; verdict: "VERIFIED" | "NEEDS_REVIEW" | "REJECTED" } {
  let score = Math.round(
    checks.problemDetection.confidence * 0.15 +
    checks.completionDetection.confidence * 0.25 +
    checks.locationMatch.confidence * 0.20 +
    checks.imageAuthenticity.confidence * 0.20 +
    checks.materialIdentification.confidence * 0.10 +
    checks.costEstimation.confidence * 0.10
  )

  if (checks.completionDetection.passed === false || 
      checks.locationMatch.passed === false || 
      checks.imageAuthenticity.passed === false) {
    score = Math.min(score, 40)
    return { score, verdict: "REJECTED" }
  }

  if (score >= 75) return { score, verdict: "VERIFIED" }
  if (score >= 50) return { score, verdict: "NEEDS_REVIEW" }
  return { score, verdict: "REJECTED" }
}
