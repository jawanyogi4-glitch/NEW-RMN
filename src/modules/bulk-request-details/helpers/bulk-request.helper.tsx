export enum ModuleTypes {
  CAMPAIGN = 'CAMPAIGN',
  ADITEM = 'AD_ITEM',
  CREATIVE = 'CREATIVE',
}

/** Same as campaigns "Import vs Update" – create (import) or update based on click/upload. */
export type BulkRequestMode = 'import' | 'update';
export enum BulkRequestModeEnum {
  Import = 'import',
  Update = 'update',
}

/** Map API operationType to bulk request mode used at details level. */
export const getBulkRequestModeFromOperationType = (operationType?: string | null): BulkRequestMode =>
  operationType?.toUpperCase() === 'UPDATE' ? BulkRequestModeEnum.Update : BulkRequestModeEnum.Import;
