import { IabVariableCategory, LeadFieldCategory, OffsiteTemplateCardVariableType } from 'types';
import * as yup from 'yup';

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
    // mcqOptions: yup
    //   .array()
    //   .of(yup.string().trim().required('Option is required'))
    //   .when('fieldType', {
    //     is: (val: OffsiteTemplateCardVariableType) => cardVariableTypeUsesOptionList(val),
    //     then: schema => schema.min(2, 'At least 2 options are required').required(),
    //     otherwise: schema => schema.notRequired(),
    //   }),
  });
}
