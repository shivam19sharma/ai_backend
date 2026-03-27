import { LocationMatchResult, PhotoInput } from "../types"
import { askGemini } from "../gemini-client"

function calculateGpsDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371e3; // metres
  const φ1 = lat1 * Math.PI/180; // φ, λ in radians
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lng2-lng1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // in metres
}

export async function matchLocation(before: PhotoInput, after: PhotoInput): Promise<LocationMatchResult> {
  
  let gpsMatch: boolean | null = null;
  let distanceStr = "Unknown";
  
  if (before.gpsLat && before.gpsLng && after.gpsLat && after.gpsLng) {
    const distance = calculateGpsDistance(before.gpsLat, before.gpsLng, after.gpsLat, after.gpsLng);
    distanceStr = distance.toFixed(2);
    gpsMatch = distance < 50; // allow 50 meters tolerance
  }

  const prompt = `You are an infrastructure inspection AI. Two photos:
- Image 1: BEFORE (original problem)
- Image 2: AFTER (completed work)

Are these from the SAME location?

Check: same buildings/landmarks, same road features, same poles/trees/signs, similar angle.
GPS data — Before: ${before.gpsLat || "N/A"},${before.gpsLng || "N/A"} | After: ${after.gpsLat || "N/A"},${after.gpsLng || "N/A"} | Distance: ${distanceStr}m

Respond ONLY in this JSON:
{
  "sameLocation": true,
  "visualMatch": true,
  "gpsMatch": true,
  "matchedLandmarks": ["building on left", "pole", "wall"],
  "discrepancies": [],
  "confidence": 89,
  "description": "Both photos from same location..."
}`

  try {
    const rawOutput = await askGemini(prompt, [before, after])
    const jsonStr = rawOutput.replace(/```json/g, "").replace(/```/g, "").trim()
    const json = JSON.parse(jsonStr)

    // Override the AI's GPS match with our haversine calculation if we have raw data
    const finalGpsMatch = gpsMatch !== null ? gpsMatch : (json.gpsMatch ?? null);

    return {
      passed: json.sameLocation,
      confidence: json.confidence,
      gpsMatch: finalGpsMatch,
      visualMatch: json.visualMatch || false,
      matchedLandmarks: json.matchedLandmarks || [],
      description: json.description || ""
    }
  } catch (err: any) {
    return {
      passed: false,
      confidence: 0,
      gpsMatch: null,
      visualMatch: false,
      matchedLandmarks: [],
      description: "Analysis inconclusive: " + err.message
    }
  }
}
