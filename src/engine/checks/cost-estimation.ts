import { CostEstimationResult, MaterialItem } from "../types"
import { MATERIAL_RATES, LABOR_CONFIG, DAILY_WAGE, EQUIPMENT_COSTS } from "../market-rates"

export function estimateCost(materials: MaterialItem[], projectType: string, billedAmount: number): CostEstimationResult {
  const lineItems = []
  let totalMaterialCost = 0

  for (const material of materials) {
    const rateCategory = MATERIAL_RATES[material.type]
    let rate = 0
    if (rateCategory) {
      if (rateCategory[material.grade]) {
        rate = rateCategory[material.grade]
      } else {
        // Fallback to first available if exact grade not found
        const firstKey = Object.keys(rateCategory)[0]
        if (firstKey) rate = rateCategory[firstKey]
      }
    }
    const estimatedAmount = material.quantityNumeric * rate
    totalMaterialCost += estimatedAmount
    lineItems.push({
      item: `${material.brand} ${material.name} (${material.grade})`,
      quantity: material.quantity,
      estimatedRate: rate,
      estimatedAmount
    })
  }

  const config = LABOR_CONFIG[projectType] || LABOR_CONFIG["other"]
  const skilledCost = config.workers * config.skilledRatio * config.days * DAILY_WAGE.skilled
  const unskilledCost = config.workers * (1 - config.skilledRatio) * config.days * DAILY_WAGE.unskilled
  const laborEstimate = skilledCost + unskilledCost

  const equipmentList = EQUIPMENT_COSTS[projectType] || []
  let equipmentEstimate = 0
  for (const eq of equipmentList) {
    equipmentEstimate += eq.rate * eq.days
  }

  const transport = totalMaterialCost * 0.10
  const supervision = (totalMaterialCost + laborEstimate) * 0.06
  const overheadEstimate = transport + supervision

  const subtotal = totalMaterialCost + laborEstimate + equipmentEstimate + overheadEstimate
  const contractorMargin = subtotal * 0.12
  const aiEstimatedCost = Math.round(subtotal + contractorMargin)

  const costMatchPercentage = Math.round(Math.max(0, Math.min(100, (1 - Math.abs(aiEstimatedCost - billedAmount) / Math.max(billedAmount, 1)) * 100)))

  let verdict: "match" | "slight_mismatch" | "significant_mismatch" | "severe_mismatch" = "match"
  if (costMatchPercentage > 80) verdict = "match"
  else if (costMatchPercentage >= 60) verdict = "slight_mismatch"
  else if (costMatchPercentage >= 40) verdict = "significant_mismatch"
  else verdict = "severe_mismatch"

  const passed = costMatchPercentage > 40
  const confidence = costMatchPercentage
  const description = `AI estimates project cost at ₹${aiEstimatedCost} based on identified materials. Contractor billed ₹${billedAmount}. Cost match: ${costMatchPercentage}%. Verdict: ${verdict}.`

  return {
    passed,
    confidence,
    aiEstimatedCost,
    contractorBilledCost: billedAmount,
    costMatchPercentage,
    lineItems,
    laborEstimate,
    equipmentEstimate,
    overheadEstimate,
    verdict,
    description
  }
}
