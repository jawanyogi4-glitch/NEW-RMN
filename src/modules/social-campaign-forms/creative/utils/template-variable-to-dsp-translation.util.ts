import type { DspTranslation, DspTranslationValueType } from '../../types/dsp-translation.types';
import type { NativeOffsiteTemplateVariableRow } from './native-offsite-template.util';
import { isNativeImageVariable } from './native-offsite-template.util';

function valueTypeForTemplateVariable(v: NativeOffsiteTemplateVariableRow): DspTranslationValueType {
  if (isNativeImageVariable(v)) return 'STRING';
  const nameLower = v.name.toLowerCase();
  if (nameLower.includes('like') || nameLower.includes('rating') || nameLower.includes('count')) {
    return 'NUMBER';
  }
  return 'STRING';
}

/**
 * Maps an offsite template variable row to {@link DspTranslation} for {@link DynamicFieldRenderer}.
 * Image (`img`) variables are still mapped but the native form renders uploads separately.
 */
export function mapTemplateVariableToDspTranslation(v: NativeOffsiteTemplateVariableRow): DspTranslation {
  const name = v.name?.trim();
  return {
    key: v.variable,
    value: null,
    type: 'NATIVE_TEMPLATE',
    valueType: valueTypeForTemplateVariable(v),
    isEditable: true,
    possibleValues: null,
    isMultiValued: false,
    ...(name ? { label: name } : {}),
  };
}
