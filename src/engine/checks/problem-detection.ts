import { ProblemDetectionResult, PhotoInput } from "../types"
import { askGemini } from "../gemini-client"

export async function detectProblem(photo: PhotoInput): Promise<ProblemDetectionResult> {
  const prompt = `You are an Indian civic infrastructure inspection AI. Analyze this photo.

Identify:
1. Problem type — one of: pothole, road_damage, broken_streetlight, open_drain, clogged_drain, garbage_pile, broken_footpath, damaged_wall, overflowing_sewer, waterlogging, broken_pipeline, other
2. Severity — minor / moderate / severe / critical
3. Estimated size/area of the problem

Respond ONLY in this JSON:
{
  "problemDetected": true,
  "problemType": "pothole",
  "severity": "severe",
  "estimatedSize": "approx 3 sqm, 6 inches deep",
  "confidence": 94,
  "description": "Large pothole on road surface..."
}

If no problem visible: problemDetected=false, confidence=0.`

  try {
    const rawOutput = await askGemini(prompt, [photo])
    const jsonStr = rawOutput.replace(/```json/g, "").replace(/```/g, "").trim()
    const json = JSON.parse(jsonStr)

    return {
      passed: json.problemDetected,
      confidence: json.confidence,
      problemType: json.problemType || "other",
      severity: json.severity || "minor",
      estimatedSize: json.estimatedSize || "Unknown",
      description: json.description || "No description provided."
    }
  } catch (err: any) {
    return {
      passed: false,
      confidence: 0,
      problemType: "other",
      severity: "minor",
      estimatedSize: "Unknown",
      description: "Analysis inconclusive: " + err.message
    }
  }
}
