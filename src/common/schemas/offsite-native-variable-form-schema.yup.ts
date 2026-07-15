import { IabVariableCategory, LeadFieldCategory, OffsiteTemplateCardVariableType } from 'types';
import * as yup from 'yup';
import { MAX_MCQ_OPTIONS, MIN_MCQ_OPTIONS } from '@/modules/creatives/submodules/template/constants/template-form.constants';

function cardVariableTypeUsesOptionList(val: OffsiteTemplateCardVariableType) {
  return val === OffsiteTemplateCardVariableType.Mcq;
}

export function createOffsiteNativeVariableFormValidationSchema() {
  const cardVariableTypeValues = Object.values(OffsiteTemplateCardVariableType) as OffsiteTemplateCardVariableType[];
  const iabCategoryValues = Object.values(IabVariableCategory) as IabVariableCategory[];
  const leadCategoryValues = Object.values(LeadFieldCategory) as LeadFieldCategory[];

  return yup.object().shape({
    name: yup.string().trim().required('Variable name is required'),
    placeholder: yup
      .string()
      .trim()
      .max(90, 'Placeholder can not exceed 90 characters.')
      .required('Placeholder is required'),
    variableGroup: yup.mixed<IabVariableCategory>().oneOf(iabCategoryValues).required(),
    fieldCategory: yup.mixed<LeadFieldCategory>().when('variableGroup', {
      is: IabVariableCategory.Lead,
      then: schema => schema.oneOf(leadCategoryValues).required('Field category is required'),
      otherwise: schema => schema.notRequired(),
    }),
    fieldType: yup
      .mixed<OffsiteTemplateCardVariableType>()
      .oneOf(cardVariableTypeValues)
      .required('Field type is required'),
    isMultiSelect: yup.boolean(),
    isEditable: yup.boolean(),
    question: yup.string().when('fieldType', {
      is: (val: OffsiteTemplateCardVariableType) => cardVariableTypeUsesOptionList(val),
      then: schema => schema.trim().required('Question is required'),
      otherwise: schema => schema.notRequired(),
    }),
    mcqOptions: yup
      .array()
      .of(yup.string())
      .when('fieldType', {
        is: (val: OffsiteTemplateCardVariableType) => cardVariableTypeUsesOptionList(val),
        then: schema =>
          schema
            .min(MIN_MCQ_OPTIONS, `At least ${MIN_MCQ_OPTIONS} options are required`)
            .max(MAX_MCQ_OPTIONS, `Maximum ${MAX_MCQ_OPTIONS} options allowed`)
            .test('non-empty-options', 'All options must have a name', options =>
              (options ?? []).every(opt => typeof opt === 'string' && opt.trim().length > 0),
            )
            .required(),
        otherwise: schema => schema.notRequired(),
      }),
  });
}
