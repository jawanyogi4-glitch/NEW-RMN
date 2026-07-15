import {
  ArchiveUnifiedCreativeCarouselDocument,
  ArchiveUnifiedCreativeCarouselMutation,
  ArchiveUnifiedCreativeCarouselMutationVariables,
  CreateNativeUnifiedCreativeDocument,
  CreateNativeUnifiedCreativeMutation,
  CreateNativeUnifiedCreativeMutationVariables,
  CreateUnifiedCreativeDocument,
  CreateUnifiedCreativeMutation,
  CreateUnifiedCreativeMutationVariables,
  GetFavoriteCreativesDocument,
  GetFavoriteCreativesQuery,
  GetFavoriteCreativesQueryVariables,
  GetLibraryCreativeAssetsDocument,
  GetLibraryCreativeAssetsQuery,
  GetLibraryCreativeAssetsQueryVariables,
  GetOffsiteCreativeByIdDocument,
  GetOffsiteCreativeByIdQuery,
  GetOffsiteCreativeByIdQueryVariables,
  GetOffsiteCreativesDocument,
  GetOffsiteCreativesQuery,
  GetOffsiteCreativesQueryVariables,
  GetUnifiedCreativeStudioTemplatesDocument,
  GetUnifiedCreativeStudioTemplatesQuery,
  GetUnifiedCreativeStudioTemplatesQueryVariables,
  SearchUnifiedCreativesDocument,
  SearchUnifiedCreativesQuery,
  SearchUnifiedCreativesQueryVariables,
  UnifiedCreativeDocument,
  UnifiedCreativeQuery,
  UnifiedCreativeQueryVariables,
  UnifiedCreativesDocument,
  UnifiedCreativeSizesDocument,
  UnifiedCreativeSizesQuery,
  UnifiedCreativeSizesQueryVariables,
  UnifiedCreativesQuery,
  UnifiedCreativesQueryVariables,
  UnifiedProductsDocument,
  UnifiedProductsQuery,
  UnifiedProductsQueryVariables,
  UnifiedTemplatesDocument,
  UnifiedTemplatesQuery,
  UnifiedTemplatesQueryVariables,
  UpdateNativeUnifiedCreativeDocument,
  UpdateNativeUnifiedCreativeMutation,
  UpdateNativeUnifiedCreativeMutationVariables,
  UpdateUnifiedCreativeCarouselDocument,
  UpdateUnifiedCreativeCarouselMutation,
  UpdateUnifiedCreativeCarouselMutationVariables,
  UpdateUnifiedCreativeStatusDocument,
  UpdateUnifiedCreativeStatusMutation,
  UpdateUnifiedCreativeStatusMutationVariables,
} from 'types';
import { AdvanceApolloContext } from '@/index';
import logger from '@/common/logger';
import GRAPHQL_CLIENT from '../network/graphql.service';

export default class UnifiedCreativeService {
  async createUnifiedCreative(
    variables: CreateUnifiedCreativeMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<CreateUnifiedCreativeMutation['createUnifiedCreative'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateUnifiedCreativeDocument,
        variables,
        context,
      });
      return response.data?.createUnifiedCreative;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async updateUnifiedCreativeStatus(
    variables: UpdateUnifiedCreativeStatusMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<UpdateUnifiedCreativeStatusMutation['updateUnifiedCreativeStatus'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateUnifiedCreativeStatusDocument,
        variables,
        context,
      });
      return response.data?.updateUnifiedCreativeStatus;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async updateUnifiedCreative(
    variables: UpdateUnifiedCreativeCarouselMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<UpdateUnifiedCreativeCarouselMutation['updateUnifiedCreative'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateUnifiedCreativeCarouselDocument,
        variables,
        context,
      });
      return response.data?.updateUnifiedCreative;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  /** NATIVE-specific mutation that returns `nativeCards.nativeCardConfig` (template-driven card flow). */
  async createNativeUnifiedCreative(
    variables: CreateNativeUnifiedCreativeMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<CreateNativeUnifiedCreativeMutation['createUnifiedCreative'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: CreateNativeUnifiedCreativeDocument,
        variables,
        context,
      });
      return response.data?.createUnifiedCreative;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async updateNativeUnifiedCreative(
    variables: UpdateNativeUnifiedCreativeMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<UpdateNativeUnifiedCreativeMutation['updateUnifiedCreative'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: UpdateNativeUnifiedCreativeDocument,
        variables,
        context,
      });
      return response.data?.updateUnifiedCreative;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async archiveUnifiedCreative(
    variables: ArchiveUnifiedCreativeCarouselMutationVariables,
    context?: AdvanceApolloContext,
  ): Promise<ArchiveUnifiedCreativeCarouselMutation['archiveUnifiedCreative'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: ArchiveUnifiedCreativeCarouselDocument,
        variables,
        context,
      });
      return response.data?.archiveUnifiedCreative;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getUnifiedCreativeSizes(
    variables: UnifiedCreativeSizesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<UnifiedCreativeSizesQuery['unifiedCreativeSizes'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: UnifiedCreativeSizesDocument,
        variables,
        context,
      });
      return response.data?.unifiedCreativeSizes;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getUnifiedCreativeById(
    variables: UnifiedCreativeQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<UnifiedCreativeQuery['unifiedCreative'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: UnifiedCreativeDocument,
        variables,
        context,
      });
      return response.data?.unifiedCreative;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getAllUnifiedCreatives(
    variables: UnifiedCreativesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<UnifiedCreativesQuery['unifiedCreatives'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: UnifiedCreativesDocument,
        variables,
        context,
      });
      return response.data?.unifiedCreatives;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getFavoriteUnifiedCreatives(
    variables: GetFavoriteCreativesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetFavoriteCreativesQuery['unifiedCreatives'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetFavoriteCreativesDocument,
        variables,
        context,
      });
      return response.data?.unifiedCreatives;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getLibraryCreativeAssets(
    variables: GetLibraryCreativeAssetsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetLibraryCreativeAssetsQuery['getLibraryCreativeAssets'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetLibraryCreativeAssetsDocument,
        variables,
        context,
      });
      return response.data?.getLibraryCreativeAssets;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getAllUnifiedTemplates(
    variables: UnifiedTemplatesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<UnifiedTemplatesQuery['templates'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: UnifiedTemplatesDocument,
        variables,
        context,
      });
      return response.data?.templates;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getAllUnifiedProducts(
    variables: UnifiedProductsQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<UnifiedProductsQuery['products'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: UnifiedProductsDocument,
        variables,
        context,
      });
      return response.data?.products;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getUnifiedCreativeStudioTemplates(
    variables?: GetUnifiedCreativeStudioTemplatesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetUnifiedCreativeStudioTemplatesQuery['getUnifiedCreativeStudioTemplates'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetUnifiedCreativeStudioTemplatesDocument,
        variables: variables || {},
        context,
      });
      return response.data?.getUnifiedCreativeStudioTemplates;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteCreatives(
    variables: GetOffsiteCreativesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetOffsiteCreativesQuery['getOffsiteCreatives'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteCreativesDocument,
        variables,
        context,
      });
      return response.data?.getOffsiteCreatives;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getOffsiteCreativeById(
    variables: GetOffsiteCreativeByIdQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<GetOffsiteCreativeByIdQuery['getOffsiteCreativeById'] | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.query({
        query: GetOffsiteCreativeByIdDocument,
        variables,
        context,
      });
      return response.data?.getOffsiteCreativeById;
    } catch (error) {
      logger.error(error);
      return undefined;
    }
  }

  async getUnifiedCreativeList(
    variables: SearchUnifiedCreativesQueryVariables,
    context?: AdvanceApolloContext,
  ): Promise<SearchUnifiedCreativesQuery | null | undefined> {
    try {
      const response = await GRAPHQL_CLIENT.mutate({
        mutation: SearchUnifiedCreativesDocument,
        variables,
        context,
      });
      return response.data;
    } catch (error) {
      logger.error('Error while fetching unified creative');
      logger.error(error);
      return undefined;
    }
  }
}
