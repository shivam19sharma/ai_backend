import { CompletionDetectionResult, PhotoInput } from "../types"
import { askGemini } from "../gemini-client"

export async function detectCompletion(photo: PhotoInput, problemType: string): Promise<CompletionDetectionResult> {
  const prompt = `You are an Indian civic infrastructure inspection AI. This photo should show COMPLETED repair work. Original problem was: ${problemType}.

Determine:
1. Has the problem been fixed?
2. Repair type visible
3. Quality — poor / average / good / excellent
4. Any visible defects?

Respond ONLY in this JSON:
{
  "workCompleted": true,
  "completionType": "road_repaired",
  "quality": "good",
  "visibleDefects": [],
  "confidence": 91,
  "description": "Road surface repaired with hot mix asphalt..."
}`

  try {
    const rawOutput = await askGemini(prompt, [photo])
    const jsonStr = rawOutput.replace(/```json/g, "").replace(/```/g, "").trim()
    const json = JSON.parse(jsonStr)

    return {
      passed: json.workCompleted,
      confidence: json.confidence,
      completionType: json.completionType || "unknown",
      quality: json.quality || "average",
      description: json.description || ""
    }
  } catch (err: any) {
    return {
      passed: false,
      confidence: 0,
      completionType: "unknown",
      quality: "poor",
      description: "Analysis inconclusive: " + err.message
    }
  }
}
