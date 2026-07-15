import {
  CreateOffsiteTemplateDocument,
  CreateOffsiteTemplateMutation,
  CreateOffsiteTemplateMutationVariables,
  CreateOffsiteVariableDocument,
  CreateOffsiteVariableMutation,
  CreateOffsiteVariableMutationVariables,
  GetAccountConfigurationDocument,
  GetAccountConfigurationQuery,
  GetOffsiteTemplatesDocument,
  GetOffsiteTemplatesQuery,
  GetOffsiteTemplatesQueryVariables,
  GetOffsiteVariableConstraintsDocument,
  GetOffsiteVariableConstraintsQuery,
  GetOffsiteVariableConstraintsQueryVariables,
  GetOffsiteVariablesDocument,
  GetOffsiteVariablesQuery,
  GetOffsiteVariablesQueryVariables,
  GetTemplateByIdDocument,
  GetTemplateByIdQuery,
  GetTemplateByIdQueryVariables,
  OffsiteTemplateChannelAdTypesByDspDocument,
  OffsiteTemplateChannelAdTypesByDspQuery,
  UpdateOffsiteTemplateBulkStatusDocument,
  UpdateOffsiteTemplateBulkStatusMutationVariables,
  UpdateOffsiteTemplateDocument,
  UpdateOffsiteTemplateMutation,
  UpdateOffsiteTemplateMutationVariables,
} from 'types';
import { AdvanceApolloContext } from '@/index';
import logger from '@/common/logger';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class OffsiteNativeCreativeService {
  async getIabVariables(
    context?: AdvanceApolloContext,
  ): Promise<GetOffsiteVariablesQuery['getOffsiteVariables'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteVariablesDocument,
        context,
      });
      return response.data?.getOffsiteVariables;
    } catch (error) {
      console.error('Error fetching IAB variables:', error);
      return undefined;
    }
  }

  async getOffsiteVariables(
    variables: GetOffsiteVariablesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetOffsiteVariablesQuery['getOffsiteVariables'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteVariablesDocument,
        variables,
        context,
      });
      return response.data?.getOffsiteVariables;
    } catch (error) {
      console.error('Error fetching offsite variables:', error);
      return undefined;
    }
  }

  async createOffsiteVariable(
    variables: CreateOffsiteVariableMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<CreateOffsiteVariableMutation['createOffsiteVariable'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateOffsiteVariableDocument,
        variables,
        context,
      });
      return response?.data?.createOffsiteVariable;
    } catch (error) {
      logger.error('Error creating offsite variable:', error);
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

  async getOffsiteVariableConstraints(
    context?: AdvanceApolloContext,
    variables?: GetOffsiteVariableConstraintsQueryVariables,
  ): Promise<GetOffsiteVariableConstraintsQuery['getOffsiteVariableConstraints'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteVariableConstraintsDocument,
        variables,
        context,
      });
      return response.data?.getOffsiteVariableConstraints;
    } catch (error) {
      console.error('Error fetching offsite variable constraints:', error);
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

  async getOffsiteTemplateChannelAdTypesByDsp(
    context?: AdvanceApolloContext,
  ): Promise<OffsiteTemplateChannelAdTypesByDspQuery['offsiteTemplateChannelAdTypesByDsp'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: OffsiteTemplateChannelAdTypesByDspDocument,
        context,
      });
      return response.data?.offsiteTemplateChannelAdTypesByDsp;
    } catch (error) {
      console.error('Error fetching offsite template channel ad types:', error);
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
