import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { CircularProgress } from '@mui/material';
import { WalletPaymentMethod } from 'types';
import { validateAndSanitizeUrl } from '@/common/helpers';
import WalletService from '@/services/wallet/wallet.service';
import { CheckCircle2Icon, CloseCircleIcon } from '@/lib/icons';
import Button from '@/components/button/button.component';
import ROUTES from '@/common/routes';
import styles from '../styles/wallet.module.scss';

const PaymentDetails = () => {
  const [responseType, setResponseType] = useState('loading');

  const router = useRouter();
  const { id, walletId, amount } = router.query as Record<string, string>;

  const walletService = new WalletService();
  useEffect(() => {
    const fetchData = async () => {
      try {
        await walletService.updateWalletBalance({
          id: walletId || '',
          walletBalanceInput: {
            paymentMethod: WalletPaymentMethod.CreditCard,
            actionType: 'FUNDS_ADDED_WITH_CREDIT_CARD',
            amount: Number(amount) || 0,
            paymentServiceToken: id,
          },
        });
        setResponseType('success');
      } catch (_error) {
        setResponseType('failure');
      }
    };
    if (id) {
      fetchData();
    }
  }, [id]);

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
    try {
      const paymentUrl = `${ROUTES.WALLET.PAYMENT}?walletId=${encodeURIComponent(
        walletId || '',
      )}&amount=${encodeURIComponent(amount || '')}`;

      // Validate the URL to prevent open redirect
      const validatedUrl = validateAndSanitizeUrl(paymentUrl, true); // Allow internal URLs for payment
      router.replace(validatedUrl);
    } catch (error) {
      console.error('Invalid payment URL:', error);
      // Fallback to a safe route
      router.replace(ROUTES.WALLET.BASE);
    }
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
