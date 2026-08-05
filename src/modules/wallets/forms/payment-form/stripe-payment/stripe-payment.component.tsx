import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { CircularProgress } from '@mui/material';
import { Button, Typography, carterColors } from 'carter-dsl';
import environments from '@/common/environments';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ROUTES from '@/common/routes';
import { usePaymentLayout } from '@/layouts/payment-layout/payment-layout.component';
import styles from './stripe-payment.module.scss';

declare global {
  interface Window {
    Stripe?: any;
  }
}

type StripePaymentProps = {
  clientSecret: string;
};

const STRIPE_APPEARANCE = {
  theme: 'stripe' as const,
  variables: {
    colorPrimary: carterColors['brand-600'],
    colorBackground: carterColors['neutral-0'],
    colorText: carterColors['text-primary'],
    colorTextSecondary: carterColors['text-secondary'],
    colorDanger: carterColors['red-500'],
    fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    borderRadius: '8px',
    spacingUnit: '4px',
  },
  rules: {
    '.Input': {
      border: `1px solid ${carterColors['neutral-300']}`,
      boxShadow: 'none',
      padding: '10px 12px',
    },
    '.Input:focus': {
      border: `1px solid ${carterColors['brand-600']}`,
      boxShadow: `0 0 0 1px ${carterColors['brand-600']}`,
    },
    '.Label': {
      fontWeight: '600',
      fontSize: '14px',
      color: carterColors['text-secondary'],
    },
  },
};

const StripePayment = ({ clientSecret }: StripePaymentProps) => {
  const { client, paymentGateway } = useConfigs();
  const { setIsProcessing } = usePaymentLayout();
  const [isStripeLoaded, setIsStripeLoaded] = useState(false);
  const [scriptLoader, setScriptLoader] = useState(true);
  const [statusLoader, setStatusLoader] = useState(false);
  const [stripe, setStripe] = useState<any>(null);
  const [stripeElements, setStripeElements] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!document.querySelector('#stripe-js')) {
      const script = document.createElement('script');
      script.id = 'stripe-js';
      script.src = 'https://js.stripe.com/v3/';
      script.async = true;
      script.onload = () => setIsStripeLoaded(true);
      document.body.appendChild(script);
      return () => {
        const scriptElement = document.querySelector('#stripe-js');
        if (scriptElement) {
          document.body.removeChild(scriptElement);
        }
      };
    }
    setIsStripeLoaded(true);
  }, []);

  useEffect(() => {
    if (!isStripeLoaded || !window.Stripe) return;

    const stripePublicKey = paymentGateway.stripe.stripePublicKey;

    if (!stripePublicKey) {
      if (typeof window !== 'undefined' && (window as any).__APP_CONFIG__) {
        setError('Stripe public key is not configured. Please check your configuration.');
        setScriptLoader(false);
      }
      return;
    }

    try {
      setStripe(window.Stripe(stripePublicKey));
      setError(null);
      setScriptLoader(false);
    } catch (err: any) {
      setError(`Error initializing Stripe: ${err.message}`);
      setScriptLoader(false);
    }
  }, [isStripeLoaded, paymentGateway]);

  useEffect(() => {
    if (!stripe || !clientSecret) return;

    const domEl = document.getElementById('stripe-payment-element');
    if (!domEl) return;

    const elements = stripe.elements({
      clientSecret,
      appearance: STRIPE_APPEARANCE,
    });
    const paymentElement = elements.create('payment', {
      layout: 'tabs',
    });
    paymentElement.mount('#stripe-payment-element');
    setStripeElements(elements);

    return () => paymentElement.unmount();
  }, [stripe, clientSecret]);

  const handleClose = () => router.replace(ROUTES.WALLET.BASE);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !stripeElements) return;

    setStatusLoader(true);
    setIsProcessing(true);
    setError(null);

    try {
      const { error: confirmError } = await stripe.confirmPayment({
        elements: stripeElements,
        redirect: 'if_required',
      });

      if (confirmError) throw new Error(confirmError.message || 'Payment confirmation failed');

      const BASE_PATH = environments.BASE_PATH ? environments.BASE_PATH : '';
      window.location.href = `${BASE_PATH}${ROUTES.WALLET.PAYMENT_COMPLETE}`;
    } catch (err: any) {
      setError(err.data?.message || err.message || 'An error occurred with your payment');
      setStatusLoader(false);
      setIsProcessing(false);
    }
  };

  const merchantName = client?.name || 'merchant';

  if (scriptLoader) {
    return (
      <div className={styles.script_loader}>
        <CircularProgress thickness={4} color="secondary" size={75} />
        <Typography variant="body-default" color={carterColors['text-secondary']}>
          Please wait, loading payment form...
        </Typography>
      </div>
    );
  }

  if (error && !stripe) {
    return (
      <div className={styles.stripe_error_container}>
        <p className={styles.stripe_error_message}>{error}</p>
        <Button variant="primary" size="small" onClick={handleClose} className={styles.stripe_submit}>
          Return to Wallet
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={styles.stripe_form}>
      <div className={styles.card_details_panel}>
        {!clientSecret ? (
          <div className={styles.script_loader}>
            <CircularProgress thickness={4} color="secondary" size={40} />
          </div>
        ) : (
          <div id="stripe-payment-element" className={styles.stripe_element} />
        )}
      </div>
      {error && <div className={styles.stripe_error}>{error}</div>}
      <Typography variant="label-default" color={carterColors['text-tertiary']} className={styles.card_disclaimer}>
        By providing your card information, you allow {merchantName} to charge your card for future payments in
        accordance with their terms.
      </Typography>
      <Button
        type="submit"
        variant="primary"
        size="small"
        disabled={!stripe || !stripeElements || statusLoader}
        loading={statusLoader}
        className={styles.stripe_submit}
      >
        Pay Now
      </Button>
    </form>
  );
};

export default StripePayment;
