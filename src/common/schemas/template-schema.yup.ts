import { TemplateSize } from 'types';
import * as yup from 'yup';

const JS_REGEX =
  /<\/?script.*?>|javascript:|function\s*\(|var\s+|let\s+|const\s+|=>|eval\s*\(|setTimeout\s*\(|setInterval\s*\(|document\.|window\.|alert\s*\(/i;

export const variableSchema = yup.object().shape({
  name: yup.string().required('Variable name is required'),
  placeholder: yup
    .string()
    .required('Placeholder name is required')
    .matches(/^%[a-zA-Z_][a-zA-Z0-9_]*%$/, 'Invalid placeholder format. Expected format: %placeholder%'),
});

export const templateSchema = yup.object().shape({
  name: yup.string().max(256, 'Template name can not exceed 256 characters.').required('Template name is required'),
  platformId: yup.string().required('Platform is required'),
  variables: yup.array().when('size', {
    is: TemplateSize.NativeFixed,
    then: schema =>
      schema
        .min(1, 'Variables are required when Template size is set to Native Fixed')
        .required('Variables are required when Template size is set to Native Fixed'),
  }),
  htmlCode: yup
    .string()
    .required('HTML Code is required')
    .test('Script Validation', 'Script is not allowed', val => !JS_REGEX.test(val ?? '')),
  cssCode: yup.string().test('Script Validation', 'Script is not allowed', val => !JS_REGEX.test(val ?? '')),
});

export const carterBidderTemplateSchema = yup.object().shape({
  name: yup.string().max(256, 'Template name can not exceed 256 characters.').required('Template name is required'),
  channels: yup
    .array()
    .of(
      yup.object().shape({
        code: yup.string().required('Channel code is required'),
      }),
    )
    .min(1, 'Please select at least one channel')
    .required('At least one channel is required'),
  iabVariables: yup.array().min(1, 'Please select at least one IAB variable').required('IAB variables are required'),
});
