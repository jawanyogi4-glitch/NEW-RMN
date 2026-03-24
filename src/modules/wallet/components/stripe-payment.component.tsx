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
import PaymentService from '@/services/payment/payment.service';
import styles from '../styles/wallet.module.scss';

declare global {
  interface Window {
    Stripe?: any;
  }
}

const StripePayment = () => {
  const { client, paymentGateway } = useConfigs();
  const [isStripeLoaded, setIsStripeLoaded] = useState(false);
  const [scriptLoader, setScriptLoader] = useState(true);
  const [statusLoader, setStatusLoader] = useState(false);
  const [stripe, setStripe] = useState<any>(null);
  const [cardElement, setCardElement] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { walletId, amount: rawAmount } = router.query;

  // Sanitize amount to prevent XSS
  const sanitizeAmount = (value: any): string => {
    if (!value || typeof value !== 'string') {
      return '0';
    }
    // Only allow digits, decimal point, and minus sign
    return value.replace(/[^\d.-]/g, '');
  };

  const amount = sanitizeAmount(rawAmount);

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

  // Initialize Stripe
  useEffect(() => {
    if (isStripeLoaded && window.Stripe) {
      const stripePublicKey = paymentGateway.stripe.stripePublicKey;

      if (!stripePublicKey) {
        setError('Stripe public key is not configured. Please check your configuration.');
        setScriptLoader(false);
        return;
      }

      try {
        const stripeInstance = window.Stripe(stripePublicKey);
        setStripe(stripeInstance);
        setScriptLoader(false);
      } catch (err: any) {
        console.error('Error initializing Stripe:', err);
        setError(`Error initializing Stripe: ${err.message}`);
        setScriptLoader(false);
      }
    }
  }, [isStripeLoaded, paymentGateway]);

  // Initialize Card Element after DOM is ready
  useEffect(() => {
    if (!stripe || scriptLoader) return;

    const stripeCardElement = document.getElementById('stripe-card-element');
    if (!stripeCardElement) return;

    const elements = stripe.elements();
    const card = elements.create('card', {
      style: {
        base: {
          fontSize: '16px',
          color: '#32325d',
          fontFamily: '-apple-system, Inter, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif',
          '::placeholder': {
            color: '#aab7c4',
          },
        },
        invalid: {
          color: '#fa755a',
          iconColor: '#fa755a',
        },
      },
    });

    card.mount('#stripe-card-element');
    setCardElement(card);

    return () => {
      card.unmount();
    };
  }, [stripe, scriptLoader]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !cardElement) {
      return;
    }

    setStatusLoader(true);
    setError(null);

    try {
      // Step 1: Get payment method from card element
      const { error: cardError, paymentMethod } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardElement,
      });

      if (cardError) {
        throw new Error(cardError.message || 'Error creating payment method');
      }

      if (!paymentMethod || !paymentMethod.id) {
        throw new Error('Failed to create payment method');
      }

      const BASE_PATH = environments.BASE_PATH ? environments.BASE_PATH : '';

      // Step 2: Make API call to backend to create a payment intent
      const paymentService = new PaymentService();
      const response = await paymentService.createPaymentIntent({
        amount: Number(amount) * 100,
        walletId: walletId as string,
        paymentMethodId: paymentMethod.id,
      });

      if (!response.clientSecret) {
        throw new Error('Invalid response from payment server');
      }

      // Step 3: Check if your backend requires any client-side actions
      if (response.requiresAction) {
        // Handle special actions like 3D Secure authentication if needed
        const { error: actionError, paymentIntent } = await stripe.handleCardAction(response.clientSecret);

        if (actionError) {
          throw new Error(actionError.message || 'Error handling card action');
        }

        // The next steps will be handled by your backend server's confirmation process
        if (paymentIntent && paymentIntent.id) {
          // Payment requires authentication - redirect to the completion page or wait for confirmation
          window.location.href = `${BASE_PATH}${ROUTES.WALLET.PAYMENT_COMPLETE}?id=${paymentIntent.id}&walletId=${walletId}&amount=${amount}`;
        }
      } else {
        // Payment intent was created and is being processed by your backend
        // Redirect to completion page to wait for confirmation
        window.location.href = `${BASE_PATH}${ROUTES.WALLET.PAYMENT_COMPLETE}?id=${response.paymentIntentId}&walletId=${walletId}&amount=${amount}`;
      }
    } catch (err: any) {
      console.error('Payment submission error:', err);
      setError(err.data?.message || err.message || 'An error occurred with your payment');
      setStatusLoader(false);

      // Add analytics or error reporting here if needed
      // reportError(err);
    } finally {
      // Clean up any loading states or UI elements if needed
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
              <div id="stripe-card-element" className={styles.stripe_element}></div>
              {error && <div className={styles.stripe_error}>{error}</div>}
              <button type="submit" disabled={!stripe || !cardElement || statusLoader} className={styles.stripe_submit}>
                Pay Now
              </button>
            </form>
          )}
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

export default StripePayment;
