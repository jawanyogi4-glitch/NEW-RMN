import { useState, useEffect, useMemo, useCallback } from 'react';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import { StudioTemplate, StudioTemplateGroup } from '../types/studio-template.types';
import {
  transformApiResponseToTemplates,
  transformApiResponseToTemplateGroups,
} from '../helpers/studio-template-transform.helper';

interface UseStudioTemplatesReturn {
  templates: StudioTemplate[];
  templateGroups: StudioTemplateGroup[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

/**
 * Hook to fetch studio templates from API
 */
export const useStudioTemplates = (): UseStudioTemplatesReturn => {
  const [templates, setTemplates] = useState<StudioTemplate[]>([]);
  const [templateGroups, setTemplateGroups] = useState<StudioTemplateGroup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const creativeService = useMemo(() => new UnifiedCreativeService(), []);

  const fetchTemplates = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await creativeService.getUnifiedCreativeStudioTemplates({
        filter: { active: true },
      });

      if (response && Array.isArray(response)) {
        // The API returns an array of arrays (already grouped)
        // Filter out null values from nested arrays
        const filteredResponse = response
          .filter((group): group is NonNullable<typeof group> => group !== null && group !== undefined)
          .map(group => 
            group.filter((template): template is NonNullable<typeof template> => 
              template !== null && template !== undefined
            )
          );
        
        const transformedTemplates = transformApiResponseToTemplates(filteredResponse);
        const transformedGroups = transformApiResponseToTemplateGroups(filteredResponse);
        setTemplates(transformedTemplates);
        setTemplateGroups(transformedGroups);
      } else {
        setTemplates([]);
        setTemplateGroups([]);
      }
    } catch (err) {
      console.error('Error fetching templates:', err);
      setError(err instanceof Error ? err : new Error('Failed to fetch templates'));
      setTemplates([]);
      setTemplateGroups([]);
    } finally {
      setIsLoading(false);
    }
  }, [creativeService]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  return {
    templates,
    templateGroups,
    isLoading,
    error,
    refetch: fetchTemplates,
  };
};

