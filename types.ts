
export interface GroundingSource {
  title?: string;
  uri?: string;
}

export interface AnalysisResult {
  report: string;
  sources: GroundingSource[];
  stockSymbol: string;
  timestamp: string;
}

export enum AnalysisStatus {
  IDLE = 'IDLE',
  LOADING = 'LOADING',
  SUCCESS = 'SUCCESS',
  ERROR = 'ERROR'
}
