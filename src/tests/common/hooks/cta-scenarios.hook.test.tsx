import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { SWRConfig } from 'swr';
import { EnumCtaScenario, EnumEntityType } from 'types';
import CtaScenarioService from '@/services/cta-scenario/cta-scenario.service';
import useCtaScenarios from '@/common/hooks/cta-scenarios.hook';

jest.mock('@/services/cta-scenario/cta-scenario.service', () => ({
  __esModule: true,
  default: jest.fn(),
}));

const getCtaScenariosMock = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  (CtaScenarioService as unknown as jest.Mock).mockImplementation(() => ({
    getCtaScenarios: getCtaScenariosMock,
  }));
});

// Fresh SWR cache per render so tests do not leak state into each other.
const wrapper = ({ children }: { children: React.ReactNode }) => (
  <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>{children}</SWRConfig>
);

const sampleScenarios = [
  { scenario: EnumCtaScenario.CampaignNoAdItems, message: 'No ad items', cta: 'Add Ad Item' },
];

describe('useCtaScenarios', () => {
  it('fetches scenarios when entityId is a valid numeric string', async () => {
    getCtaScenariosMock.mockResolvedValue(sampleScenarios);

    const { result } = renderHook(() => useCtaScenarios(EnumEntityType.Campaign, '123'), { wrapper });

    await waitFor(() => expect(result.current.scenarios).toEqual(sampleScenarios));
    expect(getCtaScenariosMock).toHaveBeenCalledWith(
      { entityType: EnumEntityType.Campaign, entityId: 123 },
      { silent: true },
    );
  });

  it('accepts a numeric entityId', async () => {
    getCtaScenariosMock.mockResolvedValue(sampleScenarios);

    renderHook(() => useCtaScenarios(EnumEntityType.AdItem, 456), { wrapper });

    await waitFor(() =>
      expect(getCtaScenariosMock).toHaveBeenCalledWith(
        { entityType: EnumEntityType.AdItem, entityId: 456 },
        { silent: true },
      ),
    );
  });

  it('does not fetch when entityId is undefined', () => {
    const { result } = renderHook(() => useCtaScenarios(EnumEntityType.Campaign, undefined), { wrapper });

    expect(getCtaScenariosMock).not.toHaveBeenCalled();
    expect(result.current.scenarios).toEqual([]);
  });

  it('does not fetch when entityId is an empty / whitespace string', () => {
    renderHook(() => useCtaScenarios(EnumEntityType.Campaign, '   '), { wrapper });
    expect(getCtaScenariosMock).not.toHaveBeenCalled();
  });

  it('does not fetch when entityId is a non-numeric string', () => {
    renderHook(() => useCtaScenarios(EnumEntityType.Campaign, 'abc'), { wrapper });
    expect(getCtaScenariosMock).not.toHaveBeenCalled();
  });

  it('returns an empty array while data is loading', () => {
    getCtaScenariosMock.mockReturnValue(new Promise(() => {}));

    const { result } = renderHook(() => useCtaScenarios(EnumEntityType.Campaign, '123'), { wrapper });

    expect(result.current.scenarios).toEqual([]);
  });
});
