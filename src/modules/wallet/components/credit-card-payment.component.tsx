import React from 'react';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { CreditCardPageProps } from '@/pages/wallet/credit-card';
import StripePayment from './stripe-payment.component';
import AciPayment from './aci-payment.component';

const CreditCard = ({ clientSecret, amount, walletId }: CreditCardPageProps) => {
  const { paymentGateway } = useConfigs();
  const { paymentGatewayType } = paymentGateway;

  if (paymentGatewayType === 'stripe') {
    return <StripePayment clientSecret={clientSecret!} intentId="" amount={amount} />;
  }

  return <AciPayment amount={amount} walletId={walletId} />;
};

export default CreditCard;
