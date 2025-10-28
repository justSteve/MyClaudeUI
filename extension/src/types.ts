// extension/src/types.ts

export interface SessionLogMetadata {
  path: string
  projectName: string
  startTime: Date
  topic?: string
  sessionId?: string
}

export interface LogChange {
  filePath: string
  type: 'created' | 'changed' | 'deleted'
  timestamp: Date
}

export interface PanelMessage {
  command: string
  payload?: any
}
