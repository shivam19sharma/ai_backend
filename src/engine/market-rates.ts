export const MATERIAL_RATES: Record<string, Record<string, number>> = {
  cement: { "OPC 53": 380, "OPC 43": 350, "PPC": 340 },
  bitumen: { "VG-30": 42000, "VG-10": 35000, "VG-40": 48000 },
  aggregate: { "20mm": 1800, "10mm": 2000, "40mm": 1600 },
  sand: { "M-Sand": 2200, "P-Sand": 2500, "River Sand": 3000 },
  steel: { "Fe500": 65, "Fe415": 60 },
}

export const LABOR_CONFIG: Record<string, { workers: number; days: number; skilledRatio: number }> = {
  pothole: { workers: 6, days: 2, skilledRatio: 0.3 },
  streetlight: { workers: 3, days: 1.5, skilledRatio: 0.5 },
  drain: { workers: 8, days: 3, skilledRatio: 0.25 },
  garbage: { workers: 5, days: 1, skilledRatio: 0.1 },
  footpath: { workers: 6, days: 3, skilledRatio: 0.3 },
  wall: { workers: 5, days: 4, skilledRatio: 0.4 },
  pipeline: { workers: 6, days: 3, skilledRatio: 0.4 },
  other: { workers: 5, days: 2, skilledRatio: 0.3 },
}

export const DAILY_WAGE = { skilled: 800, unskilled: 500 }

export const EQUIPMENT_COSTS: Record<string, Array<{ name: string; rate: number; days: number }>> = {
  pothole: [{ name: "Road Roller", rate: 8000, days: 1 }],
  streetlight: [{ name: "Ladder/Crane", rate: 3000, days: 1 }],
  drain: [{ name: "JCB", rate: 5000, days: 1 }],
  footpath: [{ name: "Concrete Mixer", rate: 2000, days: 2 }],
  wall: [{ name: "Concrete Mixer", rate: 2000, days: 2 }],
  pipeline: [{ name: "JCB", rate: 5000, days: 1 }],
  garbage: [],
  other: [],
}
