/**
 * Roboflow Inference API Integration
 * Sends an image to a Roboflow-hosted model and returns detected objects + count.
 */
export interface RoboflowPrediction {
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
  class: string;
}

export interface RoboflowResult {
  predictions: RoboflowPrediction[];
  count: number;
  avgConfidence: number;
}

/**
 * Detect objects in an image using a hosted Roboflow model.
 * @param imageBase64 - Base64 encoded image string (no data URI prefix)
 * @param modelEndpoint - Full Roboflow inference URL, e.g. https://detect.roboflow.com/{model}/{version}
 */
export async function detectObjects(
  imageBase64: string,
  modelEndpoint: string
): Promise<RoboflowResult> {
  const apiKey = process.env.ROBOFLOW_API_KEY;
  if (!apiKey) {
    throw new Error("ROBOFLOW_API_KEY is not set in environment variables.");
  }

  const url = `${modelEndpoint}?api_key=${apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: imageBase64,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Roboflow API error ${response.status}: ${errorText}`);
  }

  const data = await response.json() as { predictions: RoboflowPrediction[] };
  const predictions = data.predictions || [];
  const avgConfidence =
    predictions.length > 0
      ? Math.round(
        (predictions.reduce((sum, p) => sum + p.confidence, 0) / predictions.length) * 100
      )
      : 0;

  return {
    predictions,
    count: predictions.length,
    avgConfidence,
  };
}

/**
 * Compare before and after detection counts to compute a verification verdict.
 * Works universally for garbage, potholes, building debris, etc.
 */
export function compareDetections(
  beforeResult: RoboflowResult,
  afterResult: RoboflowResult
): { workCompleted: boolean; confidence: number; explanation: string } {
  const beforeCount = beforeResult.count;
  const afterCount = afterResult.count;

  if (beforeCount === 0 && afterCount === 0) {
    return {
      workCompleted: true,
      confidence: 70,
      explanation: "No issues detected in either photo. Area appears clean.",
    };
  }

  if (beforeCount === 0 && afterCount > 0) {
    return {
      workCompleted: false,
      confidence: 90,
      explanation: `New issues introduced after work: detected ${afterCount} problem(s) in the after photo that weren't there before.`,
    };
  }

  const reductionPercent = Math.round(
    ((beforeCount - afterCount) / beforeCount) * 100
  );

  if (reductionPercent >= 80) {
    return {
      workCompleted: true,
      confidence: Math.min(95, 70 + reductionPercent / 5),
      explanation: `${reductionPercent}% reduction in detected issues (${beforeCount} → ${afterCount}). Work successfully completed.`,
    };
  }

  if (reductionPercent >= 40) {
    return {
      workCompleted: false,
      confidence: 65,
      explanation: `Only ${reductionPercent}% reduction (${beforeCount} → ${afterCount}). Work appears partially done.`,
    };
  }

  return {
    workCompleted: false,
    confidence: 90,
    explanation: `Minimal improvement: ${beforeCount} issues before, ${afterCount} after. Work not adequately completed.`,
  };
}
