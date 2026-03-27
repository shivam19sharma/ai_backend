import { AuthenticityResult, PhotoInput } from "../types"
import { askGemini } from "../gemini-client"

export async function checkAuthenticity(before: PhotoInput, after: PhotoInput): Promise<AuthenticityResult> {
  const prompt = `You are a digital image forensics expert. Analyze these two infrastructure photos.

Check for:
1. Photoshop/editing artifacts (unnatural edges, clone stamping, inconsistent lighting)
2. AI-generated images (unusual textures, distorted text, impossible geometry)
3. Consistency with outdoor phone camera photography
4. Shadow/lighting consistency
5. Signs of reverse chronology (after taken before actual work)
6. Same photo altered to fake before/after

Respond ONLY in this JSON:
{
  "authentic": true,
  "tamperingDetected": false,
  "aiGenerated": false,
  "suspiciousElements": [],
  "confidence": 97,
  "description": "Both appear authentic phone camera photos..."
}

Be conservative — only flag with genuine reason. False positives are harmful.`

  try {
    const rawOutput = await askGemini(prompt, [before, after])
    const jsonStr = rawOutput.replace(/```json/g, "").replace(/```/g, "").trim()
    const json = JSON.parse(jsonStr)

    return {
      passed: json.authentic,
      confidence: json.confidence,
      tamperingDetected: json.tamperingDetected || false,
      aiGenerated: json.aiGenerated || false,
      description: json.description || ""
    }
  } catch (err: any) {
    return {
      passed: false,
      confidence: 0,
      tamperingDetected: false,
      aiGenerated: false,
      description: "Analysis inconclusive: " + err.message
    }
  }
}
