import { CSSProperties } from 'react';
import { NodeProps, Position, ReactFlowJsonObject } from 'reactflow';

export interface SourceTypes {
  connectionCategory: string;
  value: string;
  key: string;
  label: string;
}

export interface SourceTable {
  value: string;
  key: string;
  label: string;
}

export interface SourceNodeIF {
  source: SourceTypes;
  sourceTable: SourceTable;
}

export interface AvailableOperators {
  value: string;
  label: string;
}

export interface FilterCondition {
  label: string;
  value: string;
}
export interface SelectedColumn {
  label: string | null;
  value: string | null;
}

export interface Filters {
  index: number;
  operator: string | null;
  columnName: SelectedColumn | string;
  condition: FilterCondition | string;
  inputValue: string | null;
  columnType: string;
  availableOperator: Array<AvailableOperators>;
}

export interface Conditions {
  index: number;
  filters: Array<Filters>;
  operator: string | null;
}

export interface FilterNodeIF {
  nodeName: string;
  branchName: string;
  persistData: boolean;
  level: number | null;
  conditions: Array<Conditions>;
  removedEdgeNodesReset: boolean;
  syncDataFetched: boolean;
  disableColumnSelect: boolean;
  syncFilterDataBtnClicked: boolean;
  filterDataCount: FilterDataCount;
}

export interface FiltersData {
  [key: string]: FilterNodeIF;
}

export interface WorkflowData {
  workflowObject: ReactFlowJsonObject;
  workflowName: string;
  workFlowId: string;
  selectedSource: SourceTypes;
  selectedTable: SourceTable;
  filtersNodeData: FiltersData;
  cohortFormData: {
    id: string;
    cohortName: string;
    accountId: string;
    description: string;
    isOpenToAll: string;
    advertiserList: string;
    uploadedFileUrl: string;
    originalFileName: string;
    sourceType: string;
    scheduleHours: number;
    timezone: string;
    segment1: string;
    operation: string;
    segment2: string;
    reactflowDetails: ReactFlowJsonObject;
  };
}
export interface CanvasBuilderProps {
  workflowData: WorkflowData;
  saveWorkflowBtnClicked: boolean;
  setSaveWorkflowBtnClicked: Function;
  workflowEditMode: boolean;
  canvasFor: string;
  flowId: string | string[] | undefined;
}

export interface CustomEdgeIF {
  id: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourcePosition: Position;
  targetPosition: Position;
  style: CSSProperties;
  markerEnd: string;
  workflowEditMode: boolean;
  onEdgeDelete: Function;
}

export interface SourceNodeProps extends NodeProps {
  allSourceConnections: Array<object>;
  sourceTableOptions: Array<object>;
  sourceNodeData: SourceNodeIF;
  sourcesLoading: boolean;
  tablesLoading: boolean;
  syncDataBtnClicked: boolean;
  syncDataBtn: Function;
  sourceSyncDataFetched: boolean;
  sourceDataCount: number;
  fetchSampleData: Function;
  workflowEditMode: boolean;
  addNode: Function;
}
export interface FilterNodeProps extends NodeProps {
  selectedSourceTable: SourceTable | string;
  filterTypeOptions: Array<SourceTable> | [];
  schemaLoading: boolean;
  filtersData: FiltersData;
  updateFiltersData: Function;
  nodeDeleted: Function;
  fetchSampleData: Function;
  syncDataBtn: Function;
  canvasFor: string;
  addNode: Function;
}
export interface SourceSelectProps extends SourceNodeProps {
  key: string;
  handleId: string;
  nodeId: string;
  totalConnections: Function;
}
export interface AudienceCanvasAlert {
  [key: string]: {
    title: string;
    message: string;
    color: string;
    confirmBtnPropsText: string;
    confirmBtnPropsColor: string;
    serviceFunction: Function;
  };
}
export interface SampleData {
  columns: Array<any>;
  dataSource: Array<any>;
}
export interface FilterDataCount {
  count: number;
  percent: number;
}
