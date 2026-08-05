import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { CircularProgress } from '@mui/material';
import { WalletActionType, WalletInput, WalletKind, WalletPaymentMethod } from 'types';
import { Button, Typography, carterColors } from 'carter-dsl';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import ROUTES from '@/common/routes';
import { showAlert } from '@/redux/actions';
import WalletService from '@/services/wallet/wallet.service';
import logger from '@/common/logger';
import {
  getWalletListRoute,
  OFFSITE_STRIPE_SETUP_KEY,
  PENDING_OFFSITE_WALLET_CREATE_KEY,
  PENDING_OFFSITE_WALLET_FUND_KEY,
  clearOffsiteWalletSession,
  WalletEnums,
} from '@/modules/wallets/common/wallet.common';
import { NextPageWithLayout } from '@/types/common';
import PaymentLayout, { usePaymentLayout } from '@/layouts/payment-layout/payment-layout.component';
import styles from './stripe-mandate-payment.module.scss';

declare global {
  interface Window {
    Stripe?: any;
  }
}

type OffsiteStripeSetupSession = {
  clientSecret: string;
  intentId: string;
  amount: string;
};

type PendingOffsiteWalletCreate = {
  wallet: WalletInput;
};

type PendingOffsiteWalletFund = {
  walletId: string;
  amount: number;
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

const StripeMandatePayment: NextPageWithLayout = () => {
  const { paymentGateway } = useConfigs();
  const { platformScope } = useAccountFeatures();
  const { setAmount, setIsProcessing } = usePaymentLayout();
  const walletService = useMemo(() => new WalletService(), []);
  const router = useRouter();
  const addWalletUrl = `${ROUTES.WALLET.ADD_WALLET}?kind=OFFSITE`;
  const walletDetailsUrl =
    typeof router.query.walletId === 'string' ? `${ROUTES.WALLET.BASE}/${router.query.walletId}` : null;

  const [setupSession, setSetupSession] = useState<OffsiteStripeSetupSession | null>(null);
  const [isStripeLoaded, setIsStripeLoaded] = useState(false);
  const [scriptLoader, setScriptLoader] = useState(true);
  const [statusLoader, setStatusLoader] = useState(false);
  const [stripe, setStripe] = useState<any>(null);
  const [stripeElements, setStripeElements] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem(OFFSITE_STRIPE_SETUP_KEY);
    if (!raw) {
      router.replace(walletDetailsUrl || addWalletUrl);
      return;
    }

    try {
      const parsed = JSON.parse(raw) as OffsiteStripeSetupSession;
      if (!parsed.clientSecret || !parsed.intentId) {
        throw new Error('Invalid stripe setup session');
      }
      setSetupSession(parsed);
      setAmount(parsed.amount);
    } catch {
      clearOffsiteWalletSession();
      router.replace(walletDetailsUrl || addWalletUrl);
    }
  }, [addWalletUrl, router, setAmount, walletDetailsUrl]);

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
    if (!stripe || !setupSession?.clientSecret) return;

    const domEl = document.getElementById('stripe-offsite-setup-element');
    if (!domEl) return;

    const elements = stripe.elements({
      clientSecret: setupSession.clientSecret,
      appearance: STRIPE_APPEARANCE,
    });
    const paymentElement = elements.create('payment', {
      layout: 'tabs',
    });
    paymentElement.mount('#stripe-offsite-setup-element');
    setStripeElements(elements);

    return () => paymentElement.unmount();
  }, [stripe, setupSession?.clientSecret]);

  const handleClose = () => router.replace(walletDetailsUrl || addWalletUrl);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !stripeElements || !setupSession) return;

    setStatusLoader(true);
    setIsProcessing(true);
    setError(null);

    let createAttempted = false;

    try {
      const { error: confirmError, setupIntent } = await stripe.confirmSetup({
        elements: stripeElements,
        redirect: 'if_required',
      });

      if (confirmError) throw new Error(confirmError.message || 'Card confirmation failed');

      const setupIntentId = setupIntent?.id || setupSession.intentId;
      const rawPendingCreate = sessionStorage.getItem(PENDING_OFFSITE_WALLET_CREATE_KEY);
      const rawPendingFund = sessionStorage.getItem(PENDING_OFFSITE_WALLET_FUND_KEY);

      if (rawPendingCreate) {
        createAttempted = true;
        const pending = JSON.parse(rawPendingCreate) as PendingOffsiteWalletCreate;
        await walletService.createWallet({
          ...pending.wallet,
          paymentServiceToken: setupIntentId,
        } as WalletInput);

        clearOffsiteWalletSession();
        showAlert({ title: WalletEnums.WALLET_CREATE, variant: 'success' });
        router.replace(getWalletListRoute(WalletKind.Offsite, platformScope));
        return;
      }

      if (rawPendingFund) {
        const pending = JSON.parse(rawPendingFund) as PendingOffsiteWalletFund;
        await walletService.updateWalletBalance({
          id: pending.walletId,
          walletBalanceInput: {
            actionType: WalletActionType.Add,
            amount: pending.amount,
            paymentMethod: WalletPaymentMethod.CreditCard,
            paymentServiceToken: setupIntentId,
          },
        });

        clearOffsiteWalletSession();
        showAlert({ title: WalletEnums.WALLET_FUND_UPDATE, variant: 'success' });
        router.replace(`${ROUTES.WALLET.BASE}/${pending.walletId}`);
        return;
      }

      throw new Error('Wallet details were not found. Please go back and try again.');
    } catch (err: any) {
      if (createAttempted) {
        clearOffsiteWalletSession();
      }
      logger.error(err);
      setError(err?.message || 'An error occurred while saving your wallet');
      setStatusLoader(false);
      setIsProcessing(false);
    }
  };

  if (!setupSession) {
    return (
      <div className={styles.script_loader}>
        <CircularProgress thickness={4} color="secondary" size={75} />
        <Typography variant="body-default" color={carterColors['text-secondary']}>
          Please wait, loading payment form...
        </Typography>
      </div>
    );
  }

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
        <div id="stripe-offsite-setup-element" className={styles.stripe_element} />
      </div>
      {error && <div className={styles.stripe_error}>{error}</div>}
      <Button
        type="submit"
        variant="primary"
        size="small"
        disabled={!stripe || !stripeElements || statusLoader}
        loading={statusLoader}
        className={styles.stripe_submit}
      >
        Save Wallet
      </Button>
    </form>
  );
};

StripeMandatePayment.getLayout = page => <PaymentLayout title="Credit Card Payment">{page}</PaymentLayout>;

export default StripeMandatePayment;
