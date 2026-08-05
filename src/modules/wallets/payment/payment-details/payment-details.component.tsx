import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { CircularProgress } from '@mui/material';
import { Button, Card, Typography, carterColors } from 'carter-dsl';
import { CheckCircle2Icon, CloseCircleIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import { PaymentDetailsPageProps } from '@/pages/wallet/credit-card/payment-details';
import styles from './payment-details.module.scss';

type PaymentResponseType = 'loading' | 'success' | 'failure';

const PaymentDetails = ({ walletId }: PaymentDetailsPageProps) => {
  const [responseType, setResponseType] = useState<PaymentResponseType>('loading');
  const hasCalledUpdate = useRef(false);
  const router = useRouter();

  useEffect(() => {
    if (hasCalledUpdate.current || !walletId) return;
    hasCalledUpdate.current = true;

    const fetchData = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/api/stripe/finalize-payment`, {
          method: 'POST',
          credentials: 'same-origin',
        });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.message || 'Payment finalization failed');
        }

        setResponseType('success');
      } catch {
        setResponseType('failure');
      }
    };

    fetchData();
  }, [walletId]);

  useEffect(() => {
    const handleRouteChange = () => {
      router.reload();
    };
    router.events.on('routeChangeComplete', handleRouteChange);
    return () => {
      router.events.off('routeChangeComplete', handleRouteChange);
    };
  }, [router]);

  const handleRetryPayment = () => {
    router.replace(ROUTES.WALLET.PAYMENT);
  };

  const handleReturnToWallet = () => {
    router.push(
      {
        pathname: `${ROUTES.WALLET.BASE}/${walletId}`,
        query: {
          backUrl: 'credit_card_flow',
        },
      },
      `${ROUTES.WALLET.BASE}/${walletId}`,
    );
  };

  let statusIcon = null;

  if (responseType === 'success') {
    statusIcon = <CheckCircle2Icon width={72} height={72} />;
  } else if (responseType === 'failure') {
    statusIcon = <CloseCircleIcon width={72} height={72} />;
  }

  return (
    <div className={styles.payment_status_page}>
      {responseType === 'loading' && (
        <Card className={styles.payment_status_card}>
          <CircularProgress thickness={4} className={styles.payment_status_progress} size={45} />
          <div className={styles.payment_status_copy}>
            <Typography variant="heading-medium" color={carterColors['brand-800']}>
              Processing payment
            </Typography>
            <Typography variant="body-medium" color={carterColors['text-secondary']}>
              Hang tight as the payment is being processed...
            </Typography>
          </div>
        </Card>
      )}
      {(responseType === 'success' || responseType === 'failure') && (
        <Card className={styles.payment_status_card}>
          <div
            className={`${styles.payment_status_icon} ${
              responseType === 'failure' ? styles.payment_status_icon_failure : ''
            }`}
          >
            {statusIcon}
          </div>
          <div className={styles.payment_status_copy}>
            <Typography variant="heading-medium" color={carterColors['brand-800']}>
              {responseType === 'success' ? 'Payment Completed' : 'Payment Not Successful'}
            </Typography>
            <Typography variant="body-medium" color={carterColors['text-secondary']}>
              {responseType === 'success'
                ? 'The new wallet balance will be updated soon.'
                : 'An unexpected error has occurred and the transaction is incomplete. Please review all information and try again.'}
            </Typography>
          </div>
          <div className={styles.payment_status_actions}>
            {responseType === 'failure' && (
              <Button onClick={handleReturnToWallet} variant="secondary">
                Cancel transaction
              </Button>
            )}
            <Button onClick={responseType === 'success' ? handleReturnToWallet : handleRetryPayment}>
              {responseType === 'success' ? 'Return to Wallet Page' : 'Return and try again'}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
};

export default PaymentDetails;
