import { NextRequest, NextResponse } from "next/server"
import sharp from "sharp"
import { detectObjects, compareDetections } from "@/engine/roboflow"
import { generateTransitionVideo } from "@/engine/video"
import { uploadVideo } from "@/engine/upload"
import { sendWhatsAppMessage } from "@/whatsapp/client"

// Complete map of all supported project types and their Roboflow models
const MODEL_CONFIG: Record<string, { label: string; endpoint: string; detects: string }> = {
  garbage:  { label: "Garbage / Littering",     endpoint: "https://serverless.roboflow.com/garbage_detection-wvzwv/9",   detects: "garbage" },
  pothole:  { label: "Pothole / Road Damage",   endpoint: "https://serverless.roboflow.com/pothole-detection-lzbpk/2",   detects: "pothole" },
  building: { label: "Building / Construction", endpoint: "https://serverless.roboflow.com/building-damage-assessment/1", detects: "damage"  },
};

// Build a WhatsApp message from the Roboflow verdict
function buildMessage(
  projectLabel: string,
  verdict: { workCompleted: boolean; confidence: number; explanation: string },
  before: number,
  after: number,
  videoUrl?: string
): string {
  const icon   = verdict.workCompleted ? "✅" : "❌";
  const status = verdict.workCompleted ? "VERIFIED" : "REJECTED";
  return `${icon} *OmniWard AI Verification*

*Project Type :* ${projectLabel}
*Verdict      :* ${status}
*Confidence   :* ${verdict.confidence}%

📍 *Before:* ${before} issue(s) detected
📍 *After :* ${after} issue(s) detected

💬 _${verdict.explanation}_
${videoUrl ? `\n🎬 *Transition Video:* ${videoUrl}` : ""}
_Powered by OmniWard AI_ 🇮🇳`;
}

// GET /api/verify → Returns all project types for the frontend dropdown
export async function GET() {
  const types = Object.entries(MODEL_CONFIG).map(([key, cfg]) => ({
    value: key,
    label: cfg.label,
    detects: cfg.detects,
  }));
  return NextResponse.json({ success: true, projectTypes: types });
}

async function fileToBuffer(file: File): Promise<Buffer> {
  const ab = await file.arrayBuffer();
  return Buffer.from(new Uint8Array(ab));
}

async function compressBuffer(buf: Buffer): Promise<Buffer> {
  if (buf.length > 2 * 1024 * 1024) {
    return sharp(buf).resize(1024, 1024, { fit: "inside" }).jpeg({ quality: 75 }).toBuffer();
  }
  return buf;
}

// POST /api/verify → Run detection comparison on before/after photos + generate video
export async function POST(req: NextRequest) {
  try {
    const formData    = await req.formData();
    const beforeFile  = formData.get("beforePhoto") as File | null;
    const afterFile   = formData.get("afterPhoto") as File | null;
    const projectType = (formData.get("projectType") as string) || "garbage";
    const phonesRaw   = formData.get("phoneNumbers") as string | null;

    if (!beforeFile || !afterFile) {
      return NextResponse.json(
        { success: false, error: "Both beforePhoto and afterPhoto are required." },
        { status: 400 }
      );
    }

    // Parse phone numbers
    let phoneNumbers: string[] = [];
    if (phonesRaw) {
      try { phoneNumbers = JSON.parse(phonesRaw); }
      catch { phoneNumbers = [phonesRaw]; }
    }

    const config = MODEL_CONFIG[projectType] ?? MODEL_CONFIG.garbage;

    // Get raw buffers first (needed for both detection and video)
    const [rawBefore, rawAfter] = await Promise.all([
      fileToBuffer(beforeFile),
      fileToBuffer(afterFile),
    ]);

    // Compress for Roboflow (smaller = faster API call)
    const [compBefore, compAfter] = await Promise.all([
      compressBuffer(rawBefore),
      compressBuffer(rawAfter),
    ]);

    // Run detection + video generation in parallel
    const [beforeResult, afterResult, videoPath] = await Promise.all([
      detectObjects(compBefore.toString("base64"), config.endpoint),
      detectObjects(compAfter.toString("base64"), config.endpoint),
      generateTransitionVideo(rawBefore, rawAfter).catch(() => null),
    ]);

    const verdict = compareDetections(beforeResult, afterResult);

    // Upload video to Cloudinary for a public URL
    let videoUrl: string | null = null;
    if (videoPath) {
      try {
        videoUrl = await uploadVideo(videoPath);
      } catch (e) {
        console.warn("[Cloudinary] Upload failed, skipping video:", (e as Error).message);
      }
    }

    // Send WhatsApp notifications with inline video
    const whatsapp: { sent: number; failed: number; details: any[] } = { sent: 0, failed: 0, details: [] };
    if (phoneNumbers.length > 0) {
      const message = buildMessage(config.label, verdict, beforeResult.count, afterResult.count);
      for (const phone of phoneNumbers) {
        // 1) Send the text verdict message first
        const textResult = await sendWhatsAppMessage(phone, message);
        if (textResult.success) {
          whatsapp.sent++;
          whatsapp.details.push({ phone, status: "sent", sid: textResult.sid, type: "text" });
        } else {
          whatsapp.failed++;
          whatsapp.details.push({ phone, status: "failed", error: textResult.error, type: "text" });
        }

        // 2) Then send the video as a separate media message
        if (videoUrl) {
          await new Promise(r => setTimeout(r, 500)); // Small delay to keep message order
          const videoResult = await sendWhatsAppMessage(phone, "🎬 Before → After Transition Video", videoUrl);
          if (videoResult.success) {
            whatsapp.details.push({ phone, status: "sent", sid: videoResult.sid, type: "video" });
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      projectType,
      projectLabel: config.label,
      detects: config.detects,
      before: {
        objectsDetected: beforeResult.count,
        avgConfidence:   beforeResult.avgConfidence,
        predictions:     beforeResult.predictions,
      },
      after: {
        objectsDetected: afterResult.count,
        avgConfidence:   afterResult.avgConfidence,
        predictions:     afterResult.predictions,
      },
      verification: {
        workCompleted: verdict.workCompleted,
        confidence:    verdict.confidence,
        verdict:       verdict.workCompleted ? "VERIFIED" : "REJECTED",
        explanation:   verdict.explanation,
      },
      videoUrl,
      whatsapp: phoneNumbers.length > 0 ? whatsapp : null,
    });
  } catch (err: any) {
    console.error("[/api/verify] Error:", err.message);
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}
