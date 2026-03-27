const { GoogleGenerativeAI } = require("@google/generative-ai");

async function check() {
  const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY || "AIzaSyBUPBa2hDoduxi9Lwl8QvP2vIx-u2rtBd0");
  const modelsToTest = ["gemini-1.5-flash-8b", "gemini-1.5-pro", "gemini-1.0-pro-vision-latest"];

  for (const modelName of modelsToTest) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent("Say 'hello' in pure JSON like {\"msg\":\"hello\"}");
      console.log(`SUCCESS! ${modelName} works. Response:`, result.response.text());
    } catch (err) {
      console.error(`ERROR checking ${modelName}:`, err.message);
    }
  }
}

check();
