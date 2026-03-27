import { VerificationResult } from "../engine/types"

export function buildVerificationMessage(result: VerificationResult): string {
  const score = result.overallTrustScore
  const ts = new Date(result.timestamp).toLocaleDateString("en-IN", { 
    day: "numeric", month: "short", year: "numeric" 
  })

  // Format checks
  const checksDisplay = [
    `${result.checks.problemDetection.passed ? "✅" : "⚠️"} Problem Detection — ${result.checks.problemDetection.confidence}%`,
    `${result.checks.completionDetection.passed ? "✅" : "❌"} Completion Verification — ${result.checks.completionDetection.confidence}%`,
    `${result.checks.locationMatch.passed ? "✅" : "❌"} Location Match — ${result.checks.locationMatch.confidence}%`,
    `${result.checks.imageAuthenticity.passed ? "✅" : "❌"} Authenticity — ${result.checks.imageAuthenticity.confidence}%`,
    `${result.checks.materialIdentification.passed ? "✅" : "⚠️"} Materials Found — ${result.checks.materialIdentification.confidence}%`,
    `${result.checks.costEstimation.passed ? "✅" : "❌"} Cost Est Match — ${result.checks.costEstimation.confidence}%`
  ].join("\n")

  if (score >= 75) {
    const materials = result.checks.materialIdentification.materialsFound
      .map(m => `${m.brand} ${m.name}`).join(", ") || "None Detected"

    const billedStr = new Intl.NumberFormat("en-IN").format(result.checks.costEstimation.contractorBilledCost)

    return `🏗 *Update for your area*

✅ *${result.projectTitle}*
at ${result.projectLocation} has been *completed and verified!*

💰 Project Cost: ₹${billedStr}
🤖 AI Trust Score: *${score}%*
📊 Cost Match: ${result.checks.costEstimation.costMatchPercentage}%
🧱 Materials: ${materials}
👷 Contractor: ${result.contractorName}
📅 Verified: ${ts}

*Verification Checks:*
${checksDisplay}

_${result.summary}_

Was this work done satisfactorily?
Reply with a number:
1️⃣ Excellent
2️⃣ Good
3️⃣ Average
4️⃣ Poor
5️⃣ Work NOT done

_Verified by OmniWard AI_
_Your Tax Money — Tracked._ 🇮🇳`
  } 
  
  if (score >= 50 && score < 75) {
    return `⚠️ *Verification Update*

⚠️ *${result.projectTitle}*
at ${result.projectLocation}

Work has been submitted but *needs additional review*.

🤖 AI Trust Score: *${score}%*
📊 Status: Under Review

_${result.summary}_

_Verified by OmniWard AI_`
  }

  // REJECTED
  return `❌ *Verification Alert*

❌ *${result.projectTitle}*
at ${result.projectLocation}

AI verification has *flagged concerns* with this project.

🤖 AI Trust Score: *${score}%*
⚠️ Issues detected — investigation initiated.

_${result.summary}_

_Verified by OmniWard AI_`
}
