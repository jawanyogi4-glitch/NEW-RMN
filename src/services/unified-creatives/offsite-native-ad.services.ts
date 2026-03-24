import {
  CreateOffsiteTemplateDocument,
  CreateOffsiteTemplateMutation,
  CreateOffsiteTemplateMutationVariables,
  GetAccountConfigurationDocument,
  GetAccountConfigurationQuery,
  GetIabVariablesDocument,
  GetIabVariablesQuery,
  GetOffsiteTemplatesDocument,
  GetOffsiteTemplatesQuery,
  GetOffsiteTemplatesQueryVariables,
  GetTemplateByIdDocument,
  GetTemplateByIdQuery,
  GetTemplateByIdQueryVariables,
  UpdateOffsiteTemplateBulkStatusDocument,
  UpdateOffsiteTemplateBulkStatusMutationVariables,
  UpdateOffsiteTemplateDocument,
  UpdateOffsiteTemplateMutation,
  UpdateOffsiteTemplateMutationVariables,
} from 'types';
import { AdvanceApolloContext } from '@/index';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class OffsiteNativeCreativeService {
  async getIabVariables(context?: AdvanceApolloContext): Promise<GetIabVariablesQuery['getIabVariables'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetIabVariablesDocument,
        context,
      });
      return response.data?.getIabVariables;
    } catch (error) {
      console.error('Error fetching IAB variables:', error);
      return undefined;
    }
  }

  async createOffsiteTemplate(
    variables: CreateOffsiteTemplateMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<CreateOffsiteTemplateMutation['createOffsiteTemplate'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateOffsiteTemplateDocument,
        variables,
        context,
      });
      return response?.data?.createOffsiteTemplate;
    } catch (error) {
      console.error('Error creating offsite template:', error);
      return undefined;
    }
  }

  async updateOffsiteTemplate(
    variables: UpdateOffsiteTemplateMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<UpdateOffsiteTemplateMutation['updateOffsiteTemplate'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateOffsiteTemplateDocument,
        variables,
        context,
      });
      return response?.data?.updateOffsiteTemplate;
    } catch (error) {
      console.error('Error updating offsite template:', error);
      return undefined;
    }
  }

  async getAccountConfiguration(
    channelCode: string,
    context?: AdvanceApolloContext,
  ): Promise<GetAccountConfigurationQuery['getAccountConfiguration'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetAccountConfigurationDocument,
        variables: { channelCode },
        context,
      });
      return response.data?.getAccountConfiguration;
    } catch (error) {
      console.error('Error fetching account configuration:', error);
      return undefined;
    }
  }

  async getTemplateById(
    variables: GetTemplateByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetTemplateByIdQuery['getTemplateById'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetTemplateByIdDocument,
        variables,
        context,
      });
      return response.data?.getTemplateById;
    } catch (error) {
      console.error('Error fetching offsite templates:', error);
      return undefined;
    }
  }

  async getOffsiteTemplates(
    variables: GetOffsiteTemplatesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetOffsiteTemplatesQuery['getOffsiteTemplates'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteTemplatesDocument,
        variables,
        context,
      });
      return response.data?.getOffsiteTemplates;
    } catch (error) {
      console.error('Error fetching offsite templates:', error);
      return undefined;
    }
  }

  async updateOffsiteTemplateBulkStatus(
    variables: UpdateOffsiteTemplateBulkStatusMutationVariables,
    context?: AdvanceApolloContext,
  ) {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateOffsiteTemplateBulkStatusDocument,
        variables,
        context,
      });
      return response?.data?.updateOffsiteTemplateBulkStatus;
    } catch (error) {
      console.error('Error updating offsite template:', error);
      return undefined;
    }
  }
}
