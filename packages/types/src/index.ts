// ─── Runner ──────────────────────────────────────────────────────────────────
export interface Runner {
  id: string
  lineUserId: string
  displayName: string
  pictureUrl?: string
  registeredDistance: '5K' | '10K' | '21K'
  bibNumber?: string
  totalPoints: number
  createdAt: Date
  updatedAt: Date
}

// ─── Event ───────────────────────────────────────────────────────────────────
export interface RunEvent {
  id: string
  name: string
  description?: string
  startDate: Date
  endDate: Date
  status: 'upcoming' | 'active' | 'finished'
  createdAt: Date
}

// ─── Checkpoint ──────────────────────────────────────────────────────────────
export interface Checkpoint {
  id: string
  eventId: string
  name: string
  order: number
  latitude?: number
  longitude?: number
}

export interface CheckpointLog {
  id: string
  runnerId: string
  checkpointId: string
  eventId: string
  scannedAt: Date
}

// ─── Album ───────────────────────────────────────────────────────────────────
export interface EventPhoto {
  id: string
  eventId: string
  runnerId?: string       // null = public photo (ของกลาง)
  url: string
  thumbnailUrl?: string
  isPublic: boolean
  uploadedAt: Date
}

// ─── API Responses ───────────────────────────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

export interface CheckpointScanRequest {
  checkpointId: string
  eventId: string
}

export interface CheckpointScanResponse {
  message: string
  checkpoint: Checkpoint
  points: number
  totalPoints: number
  scannedAt: Date
}
