import React from 'react';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import StripePayment from './stripe-payment.component';
import AciPayment from './aci-payment.component';

const CreditCard = () => {
  const { paymentGateway } = useConfigs();
  const { paymentGatewayType } = paymentGateway;
  // If payment gateway is Stripe, render the Stripe component
  if (paymentGatewayType === 'stripe') {
    return <StripePayment />;
  }

  return <AciPayment />;
};

export default CreditCard;
