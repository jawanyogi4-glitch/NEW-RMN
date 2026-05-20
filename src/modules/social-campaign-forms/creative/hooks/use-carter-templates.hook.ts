import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import useSWR from 'swr';
import { ChannelCode } from 'types';
import OffsiteNativeCreativeService from '@/services/unified-creatives/offsite-native-ad.services';
import { AccountConfiguration, CarterTemplate, CarterTemplateFormData } from '../types/carter-template.types';

const offsiteService = new OffsiteNativeCreativeService();

interface UseCarterTemplatesOptions {
  enabled?: boolean;
  pageSize?: number;
  initialTemplateId?: string;
  initialFormData?: Record<string, any>;
}

export const useCarterTemplates = (options: UseCarterTemplatesOptions = {}) => {
  const { enabled = true, pageSize = 100, initialTemplateId, initialFormData } = options;

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(initialTemplateId || '');
  const [formData, setFormData] = useState<CarterTemplateFormData>({
    templateId: initialTemplateId || '',
    ...(initialFormData || {}),
  });
  const [page, setPage] = useState(1);
  const isInitialized = useRef(false);

  // Initialize with provided values when they become available (for edit mode)
  // Only run once when initial data first becomes available
  useEffect(() => {
    if (!initialTemplateId || isInitialized.current) return;

    setSelectedTemplateId(initialTemplateId);
    setFormData(prev => ({
      ...prev,
      templateId: initialTemplateId,
      ...(initialFormData || {}),
    }));
    isInitialized.current = true;
  }, [initialTemplateId, initialFormData]);

  // Fetch templates list with pagination
  const {
    data: templatesResponse,
    isLoading: isLoadingTemplates,
    isValidating: isValidatingTemplates,
    mutate: refetchTemplates,
  } = useSWR(
    enabled ? ['carter-templates', page, pageSize] : null,
    async () => {
      const response = await offsiteService.getOffsiteTemplates({
        page,
        pageSize,
        filters: {
          channels: [ChannelCode.CarterDsp],
          enabled: true,
        },
      });
      return response;
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    },
  );

  // Fetch selected template details
  const {
    data: selectedTemplate,
    isLoading: isLoadingTemplate,
    isValidating: isValidatingTemplate,
  } = useSWR(
    selectedTemplateId ? ['carter-template-detail', selectedTemplateId] : null,
    async ([, templateId]) => {
      const response = await offsiteService.getTemplateById({ id: templateId });
      return response as unknown as CarterTemplate | null;
    },
    {
      revalidateOnFocus: false,
      revalidateIfStale: true, // Force fetch even if cached
      dedupingInterval: 0, // Don't dedupe for edit mode
    },
  );

  // Fetch account configuration for validation
  const { data: accountConfig, isLoading: isLoadingConfig } = useSWR(
    enabled ? ['carter-account-config', ChannelCode.CarterDsp] : null,
    async ([, channelCode]) => {
      const response = await offsiteService.getAccountConfiguration(channelCode);
      return response as AccountConfiguration | null;
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    },
  );

  // Extract templates from response
  const templates = useMemo(
    () => templatesResponse?.content?.filter((t): t is CarterTemplate => t !== null) || [],
    [templatesResponse],
  );

  // Total count for pagination
  const totalCount = templatesResponse?.totalCount || 0;
  const hasMore = templates.length < totalCount;

  // Handle template selection
  const selectTemplate = useCallback((templateId: string) => {
    setSelectedTemplateId(templateId);
    setFormData(prev => ({
      ...prev,
      templateId,
    }));
  }, []);

  // Update form data
  const updateFormData = useCallback((field: keyof CarterTemplateFormData, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  }, []);

  // Reset form
  const resetForm = useCallback(() => {
    setFormData({
      templateId: '',
    });
    setSelectedTemplateId('');
  }, []);

  // Validate form
  const validateForm = useCallback(() => {
    const errors: Record<string, string> = {};

    if (!formData.templateId) {
      errors.templateId = 'Please select a template';
    }

    // Validate based on template variables
    if (selectedTemplate?.templateVariables) {
      selectedTemplate.templateVariables.forEach((variable: any) => {
        const value = formData[variable.variable];

        // Check if image fields have values
        if (variable.category === 'img' && !value) {
          errors[variable.variable] = `${variable.name} is required`;
        }

        // Check if required text fields have values
        if ((variable.category === 'title' || variable.category === 'desc') && !value?.trim()) {
          errors[variable.variable] = `${variable.name} is required`;
        }
      });
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  }, [formData, selectedTemplate]);

  // Load more templates (pagination)
  const loadMore = useCallback(() => {
    if (hasMore && !isValidatingTemplates) {
      setPage(prev => prev + 1);
    }
  }, [hasMore, isValidatingTemplates]);

  return {
    // Templates data
    templates,
    selectedTemplate,
    selectedTemplateId,
    accountConfig,

    // Loading states
    isLoadingTemplates: isLoadingTemplates || isValidatingTemplates,
    isLoadingTemplate: isLoadingTemplate || isValidatingTemplate,
    isLoadingConfig,

    // Pagination
    page,
    totalCount,
    hasMore,
    loadMore,

    // Form state
    formData,

    // Actions
    selectTemplate,
    updateFormData,
    resetForm,
    validateForm,
    refetchTemplates,
  };
};
