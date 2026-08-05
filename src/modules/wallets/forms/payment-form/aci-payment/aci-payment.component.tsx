import React, { useEffect, useState } from 'react';
import { CircularProgress } from '@mui/material';
import { Typography, carterColors } from 'carter-dsl';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ROUTES from '@/common/routes';
import environments from '@/common/environments';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import { usePaymentLayout } from '@/layouts/payment-layout/payment-layout.component';
import styles from './aci-payment.module.scss';

const AciPayment = () => {
  const { paymentGateway } = useConfigs();
  const { setIsProcessing } = usePaymentLayout();
  const { aci } = paymentGateway;
  const { baseCSS, baseJS, overrideCSS } = aci;
  const [isPetcoAciPaymentLoaded, setIsPetcoAciPaymentLoaded] = useState(false);
  const [scriptLoader, setScriptLoader] = useState(true);
  const [scriptLoadError, setScriptLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!baseJS) {
      return () => {};
    }

    setScriptLoadError(null);
    setIsPetcoAciPaymentLoaded(false);
    setScriptLoader(true);

    let cancelled = false;
    const script: any = document.createElement('script');
    script.src = baseJS;
    script.mode = 'no-cors';
    script.cache = 'no-cache';
    script.credentials = 'same-origin';
    script.async = true;

    const onLoad = () => {
      if (!cancelled) {
        setIsPetcoAciPaymentLoaded(true);
      }
    };

    const onError = () => {
      if (!cancelled) {
        setScriptLoader(false);
        setScriptLoadError(
          'The payment form could not be loaded. Check your connection, then refresh the page or try again later.',
        );
      }
    };

    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);
    document.body.appendChild(script);

    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = overrideCSS;
    document.body.appendChild(link);

    return () => {
      cancelled = true;
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onError);
      script.remove();
      link.remove();
    };
  }, [paymentGateway, baseJS, overrideCSS]);

  useEffect(() => {
    if (!isPetcoAciPaymentLoaded) return;

    const win: any = window;
    const BASE_PATH = environments.BASE_PATH ? environments.BASE_PATH : '';
    win?.petcoAciPayment?.init({
      callbackUrl: `${BASE_PATH}${ROUTES.WALLET.PAYMENT_COMPLETE}`,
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
        setIsProcessing(true);
      },
    });
  }, [isPetcoAciPaymentLoaded, setIsProcessing]);

  return (
    <>
      <link rel="stylesheet" href={baseCSS} />
      <div className={styles.card_details_panel}>
        {scriptLoader && (
          <div className={styles.script_loader}>
            <CircularProgress thickness={4} color="secondary" size={75} />
            <Typography variant="body-default" color={carterColors['text-secondary']}>
              Please wait, script is loading...
            </Typography>
          </div>
        )}
        {scriptLoadError && (
          <WarningBar variant="error" containerClass={styles.card_network_notice} label={scriptLoadError} />
        )}
        <div id="petco-aci-payment" />
        {!scriptLoader && !scriptLoadError && (
          <WarningBar
            variant="info"
            containerClass={styles.card_network_notice}
            label="Credit card payments are restricted to US networks only."
          />
        )}
      </div>
    </>
  );
};

export default AciPayment;
