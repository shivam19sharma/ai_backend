export interface PhotoInput {
  base64: string
  mimeType: "image/jpeg" | "image/png" | "image/webp"
  gpsLat?: number
  gpsLng?: number
  timestamp?: string
}

export interface VerificationInput {
  projectId: string
  projectType: "pothole" | "streetlight" | "drain" | "garbage" | "footpath" | "wall" | "pipeline" | "other"
  projectTitle: string
  projectLocation: string
  wardName: string
  contractorName: string
  contractorBilledAmount: number
  beforePhoto: PhotoInput
  afterPhoto: PhotoInput
  materialPhotos?: PhotoInput[]
}

export interface ProblemDetectionResult {
  passed: boolean
  confidence: number
  problemType: string
  severity: "minor" | "moderate" | "severe" | "critical"
  estimatedSize: string
  description: string
}

export interface CompletionDetectionResult {
  passed: boolean
  confidence: number
  completionType: string
  quality: "poor" | "average" | "good" | "excellent"
  description: string
}

export interface LocationMatchResult {
  passed: boolean
  confidence: number
  gpsMatch: boolean | null
  visualMatch: boolean
  matchedLandmarks: string[]
  description: string
}

export interface AuthenticityResult {
  passed: boolean
  confidence: number
  tamperingDetected: boolean
  aiGenerated: boolean
  description: string
}

export interface MaterialItem {
  type: string
  name: string
  brand: string
  grade: string
  quantity: string
  quantityNumeric: number
  unit: string
  confidence: number
}

export interface MaterialIdentificationResult {
  passed: boolean
  confidence: number
  materialsFound: MaterialItem[]
  description: string
}

export interface CostLineItem {
  item: string
  quantity: string
  estimatedRate: number
  estimatedAmount: number
}

export interface CostEstimationResult {
  passed: boolean
  confidence: number
  aiEstimatedCost: number
  contractorBilledCost: number
  costMatchPercentage: number
  lineItems: CostLineItem[]
  laborEstimate: number
  equipmentEstimate: number
  overheadEstimate: number
  verdict: "match" | "slight_mismatch" | "significant_mismatch" | "severe_mismatch"
  description: string
}

export interface VerificationResult {
  verificationId: string
  projectId: string
  projectTitle: string
  projectLocation: string
  wardName: string
  contractorName: string
  timestamp: string
  checks: {
    problemDetection: ProblemDetectionResult
    completionDetection: CompletionDetectionResult
    locationMatch: LocationMatchResult
    imageAuthenticity: AuthenticityResult
    materialIdentification: MaterialIdentificationResult
    costEstimation: CostEstimationResult
  }
  overallTrustScore: number
  verdict: "VERIFIED" | "NEEDS_REVIEW" | "REJECTED"
  summary: string
}

export interface WhatsAppResult {
  success: boolean
  messagesSent: number
  messagesFailed: number
  verificationId: string
  details: Array<{ phone: string; status: "sent" | "failed"; error?: string }>
}
