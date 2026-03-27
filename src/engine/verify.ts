import { detectProblem } from "./checks/problem-detection"
import { detectCompletion } from "./checks/completion-detection"
import { matchLocation } from "./checks/location-match"
import { checkAuthenticity } from "./checks/image-authenticity"
import { identifyMaterials } from "./checks/material-identification"
import { estimateCost } from "./checks/cost-estimation"
import { calculateTrustScore } from "./trust-score"
import { VerificationInput, VerificationResult } from "./types"
import { v4 as uuidv4 } from 'uuid'
import { askGemini } from "./gemini-client"

function fallbackResult(checkName: string) {
  return {
    passed: false,
    confidence: 0,
    description: "Check inconclusive — AI processing error for " + checkName
  }
}

export async function verifyProject(input: VerificationInput): Promise<VerificationResult> {
  const verificationId = "VRF-" + new Date().getFullYear() + "-" + uuidv4().substring(0, 8).toUpperCase()

  const defaultMaterialResult = { passed: true, confidence: 50, materialsFound: [], description: "No material photos provided — check skipped" };

  const [check1, check2, check3, check4, check5] = await Promise.allSettled([
    detectProblem(input.beforePhoto),
    detectCompletion(input.afterPhoto, input.projectType),
    matchLocation(input.beforePhoto, input.afterPhoto),
    checkAuthenticity(input.beforePhoto, input.afterPhoto),
    input.materialPhotos && input.materialPhotos.length ? identifyMaterials(input.materialPhotos) : Promise.resolve(defaultMaterialResult),
  ])

  const problemDetection = check1.status === "fulfilled" ? check1.value : { ...fallbackResult("problem detection"), problemType: "other", severity: "minor", estimatedSize: "Unknown" as const }
  const completionDetection = check2.status === "fulfilled" ? check2.value : { ...fallbackResult("completion detection"), completionType: "unknown", quality: "poor" as const }
  const locationMatch = check3.status === "fulfilled" ? check3.value : { ...fallbackResult("location match"), gpsMatch: null, visualMatch: false, matchedLandmarks: [] }
  const imageAuthenticity = check4.status === "fulfilled" ? check4.value : { ...fallbackResult("image authenticity"), tamperingDetected: false, aiGenerated: false }
  const materialIdentification = check5.status === "fulfilled" ? check5.value : { ...fallbackResult("material identification"), materialsFound: [] }

  const costEstimation = estimateCost(
    materialIdentification.materialsFound,
    input.projectType,
    input.contractorBilledAmount
  )
  
  // if no materials, alter cost estimation description to reflect that
  if (!input.materialPhotos || input.materialPhotos.length === 0) {
    costEstimation.description = "Cannot estimate cost without material photos. Proceeding with limited checks."
  }

  const checks = {
    problemDetection,
    completionDetection,
    locationMatch,
    imageAuthenticity,
    materialIdentification,
    costEstimation
  }

  const { score, verdict } = calculateTrustScore(checks)

  const summaryPrompt = `Write a 2-3 sentence verification summary for a government official.
Project: ${input.projectTitle} at ${input.projectLocation}
Problem: ${checks.problemDetection.description}
Work: ${checks.completionDetection.description}
Location: ${checks.locationMatch.description}
Authenticity: ${checks.imageAuthenticity.description}
Materials: ${checks.materialIdentification.description}
Cost: AI ₹${checks.costEstimation.aiEstimatedCost} vs billed ₹${input.contractorBilledAmount} (${checks.costEstimation.costMatchPercentage}%)
Trust Score: ${score}%, Verdict: ${verdict}

Write ONLY the summary paragraph. No JSON. No formatting. No prefixes.`

  let summary = ""
  try {
     summary = await askGemini(summaryPrompt, [], false)
  } catch (err: any) {
     summary = `Automated verification completed with score ${score}%. Verification result: ${verdict}.`
  }

  return {
    verificationId,
    projectId: input.projectId,
    projectTitle: input.projectTitle,
    projectLocation: input.projectLocation,
    wardName: input.wardName,
    contractorName: input.contractorName,
    timestamp: new Date().toISOString(),
    checks,
    overallTrustScore: score,
    verdict,
    summary
  }
}
