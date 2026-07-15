import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import { CircularProgress } from '@mui/material';
import { CloseIcon } from '@/lib/icons';
import PageHeader from '@/components/page-header/page-header.component';
import environments from '@/common/environments';
import { numericHelper } from '@/common/helpers';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ROUTES from '@/common/routes';
import rmnLogo from '@/assets/images/rmn_login_logo.svg';
import styles from '../styles/wallet.module.scss';

declare global {
  interface Window {
    Stripe?: any;
  }
}

type StripePaymentProps = {
  clientSecret: string;
  intentId?: string;
  amount: string;
};

const StripePayment = ({ clientSecret, amount }: StripePaymentProps) => {
  const { client, paymentGateway } = useConfigs();
  const [isStripeLoaded, setIsStripeLoaded] = useState(false);
  const [scriptLoader, setScriptLoader] = useState(true);
  const [statusLoader, setStatusLoader] = useState(false);
  const [stripe, setStripe] = useState<any>(null);
  const [stripeElements, setStripeElements] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Load Stripe.js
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
    } else {
      setIsStripeLoaded(true);
    }
  }, []);

  // Initialize Stripe instance
  useEffect(() => {
    if (isStripeLoaded && window.Stripe) {
      const stripePublicKey = paymentGateway.stripe.stripePublicKey;

      if (!stripePublicKey) {
        setError('Stripe public key is not configured. Please check your configuration.');
        setScriptLoader(false);
        return;
      }

      try {
        setStripe(window.Stripe(stripePublicKey));
        setScriptLoader(false);
      } catch (err: any) {
        setError(`Error initializing Stripe: ${err.message}`);
        setScriptLoader(false);
      }
    }
  }, [isStripeLoaded, paymentGateway]);

  // Mount Payment Element once stripe is ready
  useEffect(() => {
    if (!stripe || !clientSecret) return;

    const domEl = document.getElementById('stripe-payment-element');
    if (!domEl) return;

    const elements = stripe.elements({
      clientSecret,
      appearance: {
        theme: 'stripe',
        variables: {
          colorPrimary: '#32325d',
          fontFamily: '-apple-system, Inter, sans-serif',
        },
      },
    });
    const paymentElement = elements.create('payment');
    paymentElement.mount('#stripe-payment-element');
    setStripeElements(elements);

    return () => paymentElement.unmount();
  }, [stripe, clientSecret]);

  // Step 3: confirmPayment — Stripe creates pm_xxx, attaches it, and confirms in one encrypted call
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !stripeElements) return;

    setStatusLoader(true);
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
    }
  };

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
            <CloseIcon onClick={() => router.replace(ROUTES.WALLET.BASE)} size={14} />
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
          <h1>Credit Card Payment</h1>
          <p>Card Details</p>
          {scriptLoader ? (
            <div className={styles.script_loader}>
              <CircularProgress thickness={4} color="secondary" size={75} />
              <p>Please wait, loading payment form...</p>
            </div>
          ) : error && !stripe ? (
            <div className={styles.stripe_error_container}>
              <p className={styles.stripe_error_message}>{error}</p>
              <button onClick={() => router.replace(ROUTES.WALLET.BASE)} className={styles.stripe_submit}>
                Return to Wallet
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className={styles.stripe_form}>
              {!clientSecret ? (
                <div className={styles.script_loader}>
                  <CircularProgress thickness={4} color="secondary" size={40} />
                </div>
              ) : (
                <div id="stripe-payment-element" className={styles.stripe_element}></div>
              )}
              {error && <div className={styles.stripe_error}>{error}</div>}
              <button
                type="submit"
                disabled={!stripe || !stripeElements || statusLoader}
                className={styles.stripe_submit}
              >
                Pay Now
              </button>
            </form>
          )}
        </div>
        <div className={styles.right_section}>
          <h2>Order Total</h2>
          <div className={styles.fund_amount}>
            <p>Funding Amount</p>
            <p>{numericHelper(amount, { append: '$' })}</p>
          </div>
          <div className={styles.total_amount}>
            <h1>Total</h1>
            <h1>{numericHelper(amount, { append: '$' })}</h1>
          </div>
          <p className={styles.msg}>
            By confirming Payment, you agree to all Terms and Condition and Privacy Policy of the RMN Platform.
          </p>
        </div>
      </div>
    </>
  );
};

export default StripePayment;
