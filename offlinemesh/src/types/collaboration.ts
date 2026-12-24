export type CollaborationMode = 'online' | 'lan'
export type TransportState = 'local' | 'needs-address' | 'connecting' | 'connected' | 'reconnecting' | 'error'

export interface LanConnectionConfig {
  hostUrl: string
  accessKey: string
}

export interface TransportStatus {
  state: TransportState
  message?: string
}
