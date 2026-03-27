import twilio from "twilio"

const client = twilio(process.env.TWILIO_ACCOUNT_SID!, process.env.TWILIO_AUTH_TOKEN!)
const FROM = process.env.TWILIO_WHATSAPP_FROM!

/**
 * Send a WhatsApp text message. Optionally attach a video via mediaUrl.
 */
export async function sendWhatsAppMessage(
  to: string,
  body: string,
  mediaUrl?: string
): Promise<{ success: boolean; sid?: string; error?: string }> {
  try {
    let formattedTo = to.trim()
    
    if (formattedTo.startsWith("0")) formattedTo = formattedTo.substring(1)
    
    // Default to India country code if it doesn't have a '+'
    if (formattedTo.match(/^\d{10}$/)) {
      formattedTo = "+91" + formattedTo
    }

    if (!formattedTo.startsWith("whatsapp:")) {
      formattedTo = "whatsapp:" + formattedTo
    }

    const msgOptions: any = { from: FROM, to: formattedTo, body }

    // If a public video URL is provided, attach it as media
    if (mediaUrl) {
      msgOptions.mediaUrl = [mediaUrl]
    }

    const message = await client.messages.create(msgOptions)

    return { success: true, sid: message.sid }
  } catch (error: any) {
    return { success: false, error: error.message }
  }
}
