import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import { CircularProgress } from '@mui/material';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { numericHelper } from '@/common/helpers';
import ROUTES from '@/common/routes';
import environments from '@/common/environments';
import PageHeader from '@/components/page-header/page-header.component';
import { CloseIcon } from '@/lib/icons';
import rmnLogo from '@/assets/images/rmn_login_logo.svg';
import styles from '../styles/wallet.module.scss';

const AciPayment = () => {
  const { client, paymentGateway } = useConfigs();
  const { aci } = paymentGateway;
  const { baseCSS, baseJS, overrideCSS } = aci;
  const [isPetcoAciPaymentLoaded, setIsPetcoAciPaymentLoaded] = useState(false);
  const [scriptLoader, setScriptLoader] = useState(true);
  const [statusLoader, setStatusLoader] = useState(false); // need to show loader when user click confirm payment
  const router = useRouter();
  const { walletId, amount } = router.query;

  useEffect(() => {
    if (baseJS) {
      const script: any = document.createElement('script');
      script.src = baseJS;
      script.mode = 'no-cors';
      script.cache = 'no-cache';
      script.credentials = 'same-origin';
      script.async = true;
      script.addEventListener('load', () => setIsPetcoAciPaymentLoaded(true));
      document.body.appendChild(script);
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = overrideCSS;
      document.body.appendChild(link);
      return () => {
        document.body.removeChild(script);
      };
    }
    return () => {};
  }, [paymentGateway]);

  useEffect(() => {
    if (!isPetcoAciPaymentLoaded) return;

    const win: any = window;
    const BASE_PATH = environments.BASE_PATH ? environments.BASE_PATH : '';
    win?.petcoAciPayment?.init({
      callbackUrl: `${BASE_PATH}${ROUTES.WALLET.PAYMENT_COMPLETE}?walletId=${walletId}&amount=${amount}`,
      channel: 'WCS',
      hideBillingCheckbox: true,
      handleOnCancel() {
        win.location.href = `${BASE_PATH}${ROUTES.WALLET.PAYMENT}`;
      },
      handleOnReady() {
        setScriptLoader(false);
      },
      handleOnError(error: any) {
        console.error('Handle ACI error on credit card form submit', error);
      },
      handleOnAfterSubmit() {
        setStatusLoader(true);
      },
    });
  }, [isPetcoAciPaymentLoaded]);
  return (
    <>
      <PageHeader
        title={
          <div className={styles.header_container}>
            <Image src={rmnLogo} className={styles.rmn_logo} alt="RMN Logo" />
            <span className={styles.title}>
              <span>{client?.tag}</span>
            </span>
          </div>
        }
        ActionComponent={() => (
          <div className={styles.headActionForm}>
            <CloseIcon
              onClick={() => {
                router.replace(ROUTES.WALLET.BASE);
              }}
              size={14}
            />
          </div>
        )}
      />
      {statusLoader && (
        <div className={styles.loader_container}>
          <CircularProgress className={styles.status_loader} thickness={4} color="secondary" size={75} />
        </div>
      )}
      <div className={styles.credit_card_container}>
        <div className={styles.left_section}>
          <link rel="stylesheet" href={baseCSS} />
          <h1>Credit Card Payment</h1>
          <p>Card Detail</p>
          {scriptLoader && (
            <div className={styles.script_loader}>
              <CircularProgress thickness={4} color="secondary" size={75} />
              <p>Please wait, script is loading...</p>
            </div>
          )}
          <div id="petco-aci-payment" />
        </div>
        <div className={styles.right_section}>
          <h2>Order Total</h2>
          <div className={styles.fund_amount}>
            <p>Funding Amount</p>
            <p>
              {numericHelper(amount as string, {
                append: '$',
              })}
            </p>
          </div>
          <div className={styles.total_amount}>
            <h1>Total</h1>
            <h1>
              {numericHelper(amount as string, {
                append: '$',
              })}
            </h1>
          </div>
          <p className={styles.msg}>
            By confirming Payment, you agree to all Terms and Condition and Privacy Policy of the RMN Platform.
          </p>
        </div>
      </div>
    </>
  );
};
export default AciPayment;
