import React from 'react';
import '@testing-library/jest-dom';
import { render, screen, fireEvent } from '@testing-library/react';
import { CtaScenarioResponse, EnumCtaScenario } from 'types';
import SuggestedActionsSection from './suggested-actions-section.component';

jest.mock('shyftlabs-dsl', () => ({
  __esModule: true,
  Button: ({ label, onClick }: { label: string; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {label}
    </button>
  ),
  Chip: ({ label }: { label: string }) => <span data-testid="chip">{label}</span>,
  Typography: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  carterColors: new Proxy({}, { get: (_t, key) => String(key) }),
}));

jest.mock('lucide-react', () => ({ Sparkles: () => <span data-testid="sparkles" /> }));
jest.mock('@/lib/icons', () => ({ InfoIcon: () => <span data-testid="info-icon" /> }));

const scenario = (over: Partial<CtaScenarioResponse>): CtaScenarioResponse => ({
  scenario: EnumCtaScenario.CampaignNoAdItems,
  message: 'Default message',
  cta: 'Default CTA',
  ...over,
});

describe('SuggestedActionsSection', () => {
  it('renders nothing when there are no scenarios', () => {
    const { container } = render(<SuggestedActionsSection scenarios={[]} getCtaHandler={() => undefined} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when scenarios is null/undefined', () => {
    const { container } = render(<SuggestedActionsSection scenarios={null} getCtaHandler={() => undefined} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders a message row for each scenario that has a message', () => {
    render(
      <SuggestedActionsSection
        scenarios={[
          scenario({ scenario: EnumCtaScenario.CampaignNoAdItems, message: 'No ad items here' }),
          scenario({ scenario: EnumCtaScenario.CampaignEndDateApproaching, message: 'Ending soon' }),
        ]}
        getCtaHandler={() => undefined}
      />,
    );
    expect(screen.getByText('No ad items here')).toBeInTheDocument();
    expect(screen.getByText('Ending soon')).toBeInTheDocument();
  });

  it('filters out scenarios without a message and reflects count in the header chip', () => {
    render(
      <SuggestedActionsSection
        scenarios={[
          scenario({ message: 'Visible' }),
          scenario({ message: '' }),
        ]}
        getCtaHandler={() => undefined}
      />,
    );
    expect(screen.getByText('Visible')).toBeInTheDocument();
    expect(screen.getByTestId('chip')).toHaveTextContent('1');
  });

  it('renders the CTA button and fires the handler on click', () => {
    const handler = jest.fn();
    render(
      <SuggestedActionsSection
        scenarios={[scenario({ message: 'Do something', cta: 'Add Ad Item' })]}
        getCtaHandler={() => handler}
      />,
    );
    const button = screen.getByRole('button', { name: 'Add Ad Item' });
    fireEvent.click(button);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('does not render a button when the handler is undefined', () => {
    render(
      <SuggestedActionsSection
        scenarios={[scenario({ message: 'Message only', cta: 'Add Ad Item' })]}
        getCtaHandler={() => undefined}
      />,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getByText('Message only')).toBeInTheDocument();
  });

  it('does not render a button when the cta label is empty', () => {
    render(
      <SuggestedActionsSection
        scenarios={[scenario({ message: 'No cta text', cta: null })]}
        getCtaHandler={() => jest.fn()}
      />,
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('passes the scenario enum to getCtaHandler', () => {
    const getCtaHandler = jest.fn().mockReturnValue(undefined);
    render(
      <SuggestedActionsSection
        scenarios={[scenario({ scenario: EnumCtaScenario.CampaignPausedMidFlight, message: 'Paused' })]}
        getCtaHandler={getCtaHandler}
      />,
    );
    expect(getCtaHandler).toHaveBeenCalledWith(EnumCtaScenario.CampaignPausedMidFlight);
  });
});
