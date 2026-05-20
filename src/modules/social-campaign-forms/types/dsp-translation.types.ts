export type DspTranslationValueType =
  | 'STRING'
  | 'NUMBER'
  | 'ENUM'
  | 'DATE'
  | 'CURRENCY'
  | 'ARRAY'
  | 'BOOLEAN'
  | 'OTHER';

export interface DspTranslation {
  key: string;
  value: any;
  type: string;
  valueType: DspTranslationValueType;
  isEditable: boolean;
  possibleValues: string[] | null;
  isMultiValued: boolean;
  /** When set (e.g. native offsite template variable `name`), overrides formatted `key` in the UI. */
  label?: string;
}

export interface DspTranslationFieldGroup {
  adItem?: DspTranslation[];
  budget?: DspTranslation[];
  targeting?: DspTranslation[];
  other?: DspTranslation[];
}

export interface DynamicFieldRendererProps {
  field: DspTranslation;
  value: any;
  onChange: (key: string, value: any) => void;
  error?: string;
  disabled?: boolean;
  allFields?: DspTranslation[];
  formValues?: Record<string, any>;
}
