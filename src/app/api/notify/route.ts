import { NextRequest, NextResponse } from "next/server"
import { sendVerificationWhatsApp } from "@/whatsapp"
import { VerificationResult } from "@/engine/types"

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { verificationResult, phoneNumbers } = body

    if (!verificationResult || !phoneNumbers || !Array.isArray(phoneNumbers)) {
      return NextResponse.json({ success: false, error: "Missing verificationResult or phoneNumbers array" }, { status: 400 })
    }

    const result = await sendVerificationWhatsApp(verificationResult as VerificationResult, phoneNumbers)

    return NextResponse.json(result)
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 })
  }
}
