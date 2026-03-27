const { GoogleGenerativeAI } = require("@google/generative-ai");
const twilio = require("twilio");

// Load Environment Variables manually for the root script
require('dotenv').config({ path: '.env.local' });

async function checkAndNotify() {
  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY);
  const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  const FROM = process.env.TWILIO_WHATSAPP_FROM;
  
  // The phone number you've been testing with
  let targetPhone = "whatsapp:+919845415652";

  const modelsToTest = [
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
    "gemini-1.5-flash",
    "gemini-1.5-flash-8b",
    "gemini-1.5-pro"
  ];

  console.log("Testing models one by one...");

  for (const modelName of modelsToTest) {
    console.log(`\nTesting ${modelName}...`);
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      
      // Send a very basic prompt
      const result = await model.generateContent("Say 'I am working' in plain text.");
      const responseText = result.response.text();
      
      console.log(`✅ SUCCESS! ${modelName} works. Response: ${responseText}`);
      
      // If we reach here, the model worked! Send a specific WhatsApp message.
      const msgBody = `🤖 *AI Diagnostic Success*\n\nThe model *${modelName}* successfully responded and is fully working with your Google API Key!\n\nResponse: "${responseText.trim()}"`;
      
      console.log(`Sending WhatsApp message...`);
      const message = await client.messages.create({
        from: FROM,
        to: targetPhone,
        body: msgBody
      });
      
      console.log(`✅ WhatsApp sent! SID: ${message.sid}`);
      console.log(`\nStopping tests since we found a working model to save quota!`);
      return; // Stop after finding the first one that works
      
    } catch (err) {
      console.error(`❌ ERROR with ${modelName}:`, err.message);
    }
  }
  
  console.log("\n❌ ALL models completely failed on your API Key. No WhatsApp message was sent.");
}

checkAndNotify();
