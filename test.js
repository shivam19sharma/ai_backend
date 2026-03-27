const fs = require("fs");
const path = require("path");

async function testVerify() {
  const beforePath = path.join(__dirname, "test-images", "before.jpg.png");
  const afterPath = path.join(__dirname, "test-images", "after.jpg.png");

  if (!fs.existsSync(beforePath) || !fs.existsSync(afterPath)) {
    console.error("❌ Add 'before.jpg.png' and 'after.jpg.png' to the test-images/ folder first.");
    return;
  }

  const beforeBuffer = fs.readFileSync(beforePath);
  const afterBuffer = fs.readFileSync(afterPath);

  const beforeFile = new Blob([beforeBuffer], { type: "image/png" });
  const afterFile = new Blob([afterBuffer], { type: "image/png" });

  const formData = new FormData();
  formData.append("beforePhoto", beforeFile, "before.png");
  formData.append("afterPhoto", afterFile, "after.png");
  formData.append("projectType", "garbage"); // Change to "pothole" or "building" as needed
  formData.append("phoneNumbers", JSON.stringify(["+919845415652"])); // Your WhatsApp number

  console.log("Sending POST to http://localhost:3000/api/verify...");

  try {
    const res = await fetch("http://localhost:3000/api/verify", {
      method: "POST",
      body: formData,
    });

    const json = await res.json();
    console.log("\nResponse JSON:");
    console.log(JSON.stringify(json, null, 2));

    if (json.verification) {
      const v = json.verification;
      console.log(`\n==============================================`);
      console.log(`VERDICT        : ${v.verdict}`);
      console.log(`CONFIDENCE     : ${v.confidence}%`);
      console.log(`EXPLANATION    : ${v.explanation}`);
      console.log(`Objects Before : ${json.before?.objectsDetected}`);
      console.log(`Objects After  : ${json.after?.objectsDetected}`);
      console.log(`==============================================`);
    }
  } catch (err) {
    console.error("Fetch failed:", err);
  }
}

testVerify();
