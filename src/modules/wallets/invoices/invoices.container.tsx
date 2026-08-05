import { useMemo } from 'react';
import { Accordion, Callout, Card, carterColors, defineTabs, PageHeader, Tabs, Typography } from 'carter-dsl';
import useSWR from 'swr';
import { WalletKind } from 'types';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { BookCheck, InfoIcon, WalletMinimal } from '@/lib/icons';
import { NextPageWithLayout } from '@/types/common';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import InvoicesService from '@/services/wallet/invoices.services';
import { Skeleton } from '@/lib/material-ui';
import { numericHelper } from '@/common/helpers';
import styles from './invoices.module.scss';
import CCInvoices from './components/cc-invoices/cc-invoices.component';
import IOInvoices from './components/io-invoices/io-invoices.component';
import OnsiteInvoices from './components/onsite-invoices/onsite-invoices.component';

const ONSITE_TAB = 'onsite-invoices';
const CC_TAB = 'cc-invoices';
const IO_TAB = 'io-invoices';

const formatCurrency = (value?: number) => numericHelper(value ?? '', { append: '$', trimTo: 5, shorten: true });

const getCollectedPercentOfBilled = (collected?: number, billed?: number) => {
  if (!billed) return 0;
  return Math.round(((collected ?? 0) / billed) * 100);
};

const WalletInvoices: NextPageWithLayout = () => {
  const { platformScope } = useAccountFeatures();
  const invoicesService = useMemo(() => new InvoicesService(), []);

  const isOnsiteEnabled = platformScope.onsite;
  const isOffsiteEnabled = platformScope.offsite;
  const defaultTab = isOnsiteEnabled ? ONSITE_TAB : CC_TAB;
  const { currentTab, handleTabChange } = useTabChangeHelper({ defaultTab });

  const { isLoading, data } = useSWR(isOffsiteEnabled ? { key: 'invoices-summary' } : null, () =>
    invoicesService.getInvoicesSummary({ filters: { kind: WalletKind.Offsite } }),
  );

  const tabs = useMemo(
    () =>
      defineTabs([
        {
          label: 'Onsite Invoices',
          value: ONSITE_TAB,
          content: OnsiteInvoices,
          visible: isOnsiteEnabled,
        },
        {
          label: 'Credit Card',
          value: CC_TAB,
          content: CCInvoices,
          visible: isOffsiteEnabled,
        },
        {
          label: 'IO Contract',
          value: IO_TAB,
          content: IOInvoices,
          visible: isOffsiteEnabled,
        },
      ]),
    [isOnsiteEnabled, isOffsiteEnabled],
  );

  const overviewCards = useMemo(() => {
    const collectedPercent = getCollectedPercentOfBilled(
      data?.ccInvoicesSummary?.collected,
      data?.ccInvoicesSummary?.billed,
    );
    return [
      {
        title: 'Billed',
        value: formatCurrency(data?.ccInvoicesSummary?.billed),
        description: 'All invoices',
      },
      {
        title: 'Collected',
        value: formatCurrency(data?.ccInvoicesSummary?.collected),
        description: `${collectedPercent}% of billed`,
      },
      {
        title: 'Outstanding',
        value: formatCurrency(data?.ccInvoicesSummary?.outstanding),
        description: `Not yet due`,
      },
      {
        title: 'Overdue',
        value: formatCurrency(data?.ccInvoicesSummary?.overdue),
        description: `Needs attention`,
      },
    ];
  }, [data]);

  const isOverviewVisible = isOffsiteEnabled && currentTab !== ONSITE_TAB;

  return (
    <div className={styles.container}>
      <PageHeader
        title="Invoices"
        sticky
        breadcrumbs={[
          {
            label: 'Wallet',
          },
          {
            label: 'Invoices',
          },
        ]}
      />
      {isOffsiteEnabled && (
        <div
          className={`${styles.overview_collapse} ${isOverviewVisible ? styles.overview_expanded : ''}`}
          aria-hidden={!isOverviewVisible}
        >
          <div className={styles.overview_collapse_inner}>
            <div className={styles.overview_cards}>
              {overviewCards.map(card => (
                <Card key={card.title} className={styles.overview_card}>
                  <Typography variant="label-default" color={carterColors['neutral-500']}>
                    {card.title}
                  </Typography>
                  {isLoading ? (
                    <Skeleton variant="text" className={styles.overview_card_value} width={100} height={30} />
                  ) : (
                    <Typography
                      variant="heading-large"
                      color={carterColors['brand-800']}
                      className={styles.overview_card_value}
                    >
                      {card.value}
                    </Typography>
                  )}
                  <Typography variant="label-default" color={carterColors['neutral-500']}>
                    {card.description}
                  </Typography>
                </Card>
              ))}
            </div>

            <Accordion icon={<InfoIcon />} variant="filled" label="How fees are calculated">
              <div className={styles.accordion_container}>
                <div className={styles.accordion_content}>
                  <div className={styles.accordion_header}>
                    <BookCheck size={20} color={carterColors['brand-800']} />
                    <Typography variant="heading-medium" color={carterColors['brand-800']}>
                      BYOS · own seat
                    </Typography>
                  </div>
                  <Callout
                    title="Platform fee & media fee on the gross budget"
                    description="Total Ad Spend including the platform fees the channel charges."
                  />
                </div>
                <div className={styles.accordion_divider} />
                <div className={styles.accordion_content}>
                  <div className={styles.accordion_header}>
                    <WalletMinimal size={20} color={carterColors['brand-800']} />
                    <Typography variant="heading-medium" color={carterColors['brand-800']}>
                      Carter seat
                    </Typography>
                  </div>
                  <Callout
                    title="Platform fee & media fee on the net budget "
                    description="Total Ad Spend excluding the platform fees the channel charges."
                  />
                </div>
              </div>
            </Accordion>
          </div>
        </div>
      )}
      <Tabs tabs={tabs} defaultTab={defaultTab} activeTab={currentTab} onTabChange={handleTabChange} />
    </div>
  );
};

WalletInvoices.getLayout = page => {
  return <InternalLayout head={{ title: 'Wallet Invoices' }}>{page}</InternalLayout>;
};

export default WalletInvoices;
