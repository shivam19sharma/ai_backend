import { MaterialIdentificationResult, PhotoInput } from "../types"
import { askGemini } from "../gemini-client"

export async function identifyMaterials(photos: PhotoInput[]): Promise<MaterialIdentificationResult> {
  if (!photos || photos.length === 0) {
    return {
      passed: false,
      confidence: 0,
      materialsFound: [],
      description: "No material photos provided."
    }
  }

  const prompt = `You are an Indian construction material expert. Analyze these site photos.

For each material, identify: type, brand (UltraTech/ACC/Ambuja/Tiki Tar/Birla/Dalmia/Ramco/Tata Tiscon/JSW/SAIL), grade (OPC 33/43/53, PPC, VG-10/30/40, Fe415/500, 10mm/20mm/40mm, M-Sand), quantity (count bags, estimate volumes).

Respond ONLY in this JSON:
{
  "materialsFound": [
    {
      "type": "cement",
      "name": "OPC 53 Grade Cement",
      "brand": "UltraTech",
      "grade": "OPC 53",
      "quantity": "12 bags",
      "quantityNumeric": 12,
      "unit": "bags",
      "confidence": 88
    }
  ],
  "overallConfidence": 82,
  "description": "12 bags UltraTech OPC 53 cement..."
}

If nothing identifiable, return empty materialsFound with low confidence.`

  try {
    const rawOutput = await askGemini(prompt, photos)
    const jsonStr = rawOutput.replace(/```json/g, "").replace(/```/g, "").trim()
    const json = JSON.parse(jsonStr)

    const materialsFound = Array.isArray(json.materialsFound) ? json.materialsFound : []

    return {
      passed: materialsFound.length > 0,
      confidence: json.overallConfidence || 0,
      materialsFound: materialsFound,
      description: json.description || ""
    }
  } catch (err: any) {
    return {
      passed: false,
      confidence: 0,
      materialsFound: [],
      description: "Analysis inconclusive: " + err.message
    }
  }
}
