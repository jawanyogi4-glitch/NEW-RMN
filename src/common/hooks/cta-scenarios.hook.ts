import { useMemo } from 'react';
import useSWR from 'swr';
import { CtaScenarioResponse, EnumEntityType } from 'types';
import CtaScenarioService from '@/services/cta-scenario/cta-scenario.service';

const useCtaScenarios = (entityType: EnumEntityType, entityId?: string | number | null) => {
  const ctaScenarioService = useMemo(() => new CtaScenarioService(), []);

  const numericEntityId = entityId !== null && entityId !== undefined && `${entityId}`.trim() !== ''
    ? Number(entityId)
    : undefined;

  const isValidEntityId = numericEntityId !== undefined && Number.isFinite(numericEntityId);

  const { data, isLoading, mutate } = useSWR(
    isValidEntityId ? { key: 'cta-scenarios', entityType, entityId: numericEntityId } : null,
    payload => ctaScenarioService.getCtaScenarios({ entityType: payload.entityType, entityId: payload.entityId }, { silent: true }),
  );

  return {
    scenarios: (data ?? []) as Array<CtaScenarioResponse>,
    isLoadingScenarios: isLoading,
    refetchScenarios: mutate,
  };
};

export default useCtaScenarios;
