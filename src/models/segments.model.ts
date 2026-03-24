export interface SegmentBase {
  id: string;
  name: string;
  type: AudienceType;
}

export enum AudienceType {
  CSV = 'static',
  DYNAMIC = 'dynamic',
  COMBINATION = 'combination',
}

export enum ExecutionStatus {
  SUCCESS = 'success',
  FAILED = 'failed',
  IN_PROGRESS = 'in progress',
}

export interface Segment extends SegmentBase {
  advertisersList: Array<{ id: number; name: string }>;
  createdAt: Date;
  createdBy: string | null;
  description: string;
  executionStatus: ExecutionStatus;
  id: string;
  isActive: boolean;
  isOpenToAll: boolean;
  name: string;
  type: AudienceType;
  lastSync: Date | null;
  lastSuccessfulSync: Date | null;
  percent_data: number | null;
  updateAt: Date | null;
  updateBy: string | null;
}
