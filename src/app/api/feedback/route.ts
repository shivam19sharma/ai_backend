import { NextRequest, NextResponse } from "next/server"

// In-memory store for Hackathon
const feedbackStore = new Map<string, any>()
const fraudAlerts: any[] = []

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { verificationId, phone, rating, comment } = body

    if (!verificationId || !phone || typeof rating !== "number") {
      return NextResponse.json({ success: false, error: "Missing required fields: verificationId, phone, rating" }, { status: 400 })
    }

    if (rating < 1 || rating > 5) {
      return NextResponse.json({ success: false, error: "Rating must be between 1 and 5" }, { status: 400 })
    }

    const record = {
      verificationId,
      phone,
      rating,
      comment: comment || "",
      timestamp: new Date().toISOString()
    }

    feedbackStore.set(`${verificationId}_${phone}`, record)

    if (rating === 5) { // "Work NOT done"
      console.log(`🚨 FRAUD ALERT: Citizen reports work NOT done for ${verificationId}`)
      fraudAlerts.push(record)
    }

    return NextResponse.json({ 
      success: true, 
      message: "Feedback recorded" 
    })
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}

export async function GET() {
  // Simple retrieval of fraud alerts for testing
  return NextResponse.json({ fraudAlerts })
}
