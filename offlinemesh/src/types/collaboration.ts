export type CollaborationMode = 'online' | 'lan'
export type TransportState =
  | 'local'
  | 'needs-auth'
  | 'needs-address'
  | 'connecting'
  | 'syncing'
  | 'connected'
  | 'reconnecting'
  | 'error'

export interface LanConnectionConfig {
  hostUrl: string
  accessKey: string
}

export interface TransportStatus {
  state: TransportState
  message?: string
}
