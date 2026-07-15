import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { CircularProgress } from '@mui/material';
import { CheckCircle2Icon, CloseCircleIcon } from '@/lib/icons';
import Button from '@/components/button/button.component';
import ROUTES from '@/common/routes';
import { PaymentDetailsPageProps } from '@/pages/wallet/credit-card/payment-details';
import styles from '../styles/wallet.module.scss';

const PaymentDetails = ({ walletId }: PaymentDetailsPageProps) => {
  const [responseType, setResponseType] = useState('loading');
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
    // If the component is unmounted, unsubscribe
    // from the event with the `off` method:
    return () => {
      router.events.off('routeChangeComplete', handleRouteChange);
    };
  }, [router]);

  const handleRetryPayment = () => {
    router.replace(ROUTES.WALLET.PAYMENT);
  };

  return (
    <>
      {responseType === 'loading' && (
        <div className={styles.spinner}>
          <CircularProgress thickness={4} color="secondary" size={75} />
          <p>Hang tight as the payment is being processed...</p>
        </div>
      )}
      {responseType === 'success' && (
        <div className={styles.successContainer}>
          <CheckCircle2Icon width={70} height={70} />
          <h2>Payment Completed</h2>
          <p className={styles.message}>The new wallet balance will be updated soon.</p>
          <Button
            onClick={() =>
              router.push(
                {
                  pathname: `${ROUTES.WALLET.BASE}/${walletId}`,
                  query: {
                    backUrl: 'credit_card_flow',
                  },
                },
                `${ROUTES.WALLET.BASE}/${walletId}`,
              )
            }
            className={styles.actionButton}
            title="Return to Wallet Page"
            variant="primary"
          />
        </div>
      )}
      {responseType === 'failure' && (
        <div className={styles.failureContainer}>
          <CloseCircleIcon width={70} height={70} />
          <h2>Payment Not Successful</h2>
          <p className={styles.message}>
            An unexpected error has occured and the transaction is incomplete. Please review all information and try
            again.
          </p>
          <div className={styles.actions}>
            <Button
              onClick={() =>
                router.push(
                  {
                    pathname: `${ROUTES.WALLET.BASE}/${walletId}`,
                    query: {
                      backUrl: 'credit_card_flow',
                    },
                  },
                  `${ROUTES.WALLET.BASE}/${walletId}`,
                )
              }
              className={styles.cancelButton}
              title="Cancel transaction"
              variant="secondary"
            />
            <Button onClick={handleRetryPayment} title="Return and try again" variant="primary" />
          </div>
        </div>
      )}
    </>
  );
};
export default PaymentDetails;
