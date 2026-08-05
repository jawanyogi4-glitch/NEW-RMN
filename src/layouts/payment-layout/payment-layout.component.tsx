import React, { createContext, PropsWithChildren, useContext, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { CircularProgress } from '@mui/material';
import { Button, Card, HyperLink, Typography, carterColors } from 'carter-dsl';
import { CloseIcon } from '@/lib/icons';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { numericHelper } from '@/common/helpers';
import ROUTES from '@/common/routes';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import styles from './payment-layout.module.scss';

type PaymentLayoutContextValue = {
  setIsProcessing: (value: boolean) => void;
  setAmount: (value: string) => void;
};

const PaymentLayoutContext = createContext<PaymentLayoutContextValue | null>(null);

export const usePaymentLayout = (): PaymentLayoutContextValue => {
  const context = useContext(PaymentLayoutContext);
  if (!context) {
    throw new Error('usePaymentLayout must be used within PaymentLayout');
  }
  return context;
};

type PaymentLayoutProps = PropsWithChildren<{
  title?: string;
}>;

const PaymentLayoutChrome = ({ children }: PropsWithChildren) => {
  const router = useRouter();
  const { client } = useConfigs();
  const [amount, setAmount] = useState('0');
  const [isProcessing, setIsProcessing] = useState(false);

  const termsUrl = client?.termsAndCondition || '#';
  const privacyUrl = client?.privacyPolicy || '#';

  const contextValue = useMemo(
    () => ({
      setIsProcessing,
      setAmount,
    }),
    [],
  );

  const handleClose = () => router.replace(ROUTES.WALLET.BASE);

  return (
    <PaymentLayoutContext.Provider value={contextValue}>
      <div className={styles.checkout_page}>
        <header className={styles.checkout_topbar}>
          <div className={styles.checkout_brand}>
            {client?.logo ? (
              <img src={client.logo} className={styles.checkout_logo} alt={`${client.name || 'Carter'} logo`} />
            ) : null}
          </div>
        </header>

        {isProcessing && (
          <div className={styles.loader_container}>
            <CircularProgress className={styles.status_loader} thickness={4} color="secondary" size={75} />
          </div>
        )}

        <main className={styles.checkout_main}>
          <Card className={styles.checkout_card} padding="10px 24px 24px">
            <div className={styles.checkout_card_header}>
              <Typography as="h1" variant="heading-display" color={carterColors['brand-700']}>
                Payment
              </Typography>
              <Button
                type="button"
                variant="tertiary"
                size="small"
                aria-label="Close"
                onClick={handleClose}
                startIcon={<CloseIcon size={20} color={carterColors['text-secondary']} />}
              />
            </div>

            <div className={styles.checkout_content}>
              <div className={styles.checkout_left}>
                <Typography
                  as="h2"
                  variant="body-large"
                  color={carterColors['text-primary']}
                  className={styles.section_title}
                >
                  Payment Details
                </Typography>
                {children}
              </div>

              <div className={styles.checkout_divider} aria-hidden />

              <aside className={styles.checkout_right}>
                <Typography
                  as="h2"
                  variant="body-large"
                  color={carterColors['text-primary']}
                  className={styles.section_title}
                >
                  Order Total
                </Typography>

                <div className={styles.summary_table}>
                  <div className={styles.summary_row}>
                    <Typography variant="body-strong" color={carterColors['text-secondary']}>
                      Funding Amount
                    </Typography>
                    <Typography variant="body-strong" color={carterColors['text-primary']}>
                      {numericHelper(amount, { append: '$' })}
                    </Typography>
                  </div>
                  <div className={styles.summary_divider} />
                  <div className={styles.summary_row}>
                    <Typography
                      variant="body-large"
                      color={carterColors['text-primary']}
                      className={styles.section_title}
                    >
                      Total
                    </Typography>
                    <Typography
                      variant="body-large"
                      color={carterColors['text-primary']}
                      className={styles.section_title}
                    >
                      {numericHelper(amount, { append: '$' })}
                    </Typography>
                  </div>
                </div>

                <Typography variant="label-default" color={carterColors['text-tertiary']} className={styles.terms_msg}>
                  By confirming payment, you agree to all{' '}
                  <HyperLink
                    href={termsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="label-default"
                    color={carterColors['brand-700']}
                  >
                    Terms and Conditions
                  </HyperLink>{' '}
                  and{' '}
                  <HyperLink
                    href={privacyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="label-default"
                    color={carterColors['brand-700']}
                  >
                    Privacy Policy
                  </HyperLink>{' '}
                  of the Carter Platform.
                </Typography>
              </aside>
            </div>
          </Card>
        </main>
      </div>
    </PaymentLayoutContext.Provider>
  );
};

const PaymentLayout = ({ children, title = 'Payment' }: PaymentLayoutProps) => (
  <DataLayout title={title}>
    <PaymentLayoutChrome>{children}</PaymentLayoutChrome>
  </DataLayout>
);

export default PaymentLayout;
