import { sendWhatsAppMessage } from "./client"
import { buildVerificationMessage } from "./templates"
import { VerificationResult, WhatsAppResult } from "../engine/types"

export async function sendVerificationWhatsApp(
  result: VerificationResult,
  phoneNumbers: string[]
): Promise<WhatsAppResult> {
  const body = buildVerificationMessage(result)
  
  let messagesSent = 0
  let messagesFailed = 0
  const details = []

  for (const phone of phoneNumbers) {
    const res = await sendWhatsAppMessage(phone, body)
    if (res.success) {
      messagesSent++
      details.push({ phone, status: "sent" as const })
    } else {
      messagesFailed++
      details.push({ phone, status: "failed" as const, error: res.error })
    }
    // 500ms delay to avoid rate limiting
    await new Promise(resolve => setTimeout(resolve, 500))
  }

  return {
    success: messagesFailed === 0 && phoneNumbers.length > 0,
    messagesSent,
    messagesFailed,
    verificationId: result.verificationId,
    details
  }
}
