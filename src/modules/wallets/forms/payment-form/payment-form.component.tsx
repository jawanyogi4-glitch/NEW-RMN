import React, { useEffect } from 'react';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import { CreditCardPageProps } from '@/pages/wallet/credit-card';
import { NextPageWithLayout } from '@/types/common';
import PaymentLayout, { usePaymentLayout } from '@/layouts/payment-layout/payment-layout.component';
import StripePayment from './stripe-payment/stripe-payment.component';
import AciPayment from './aci-payment/aci-payment.component';

const CreditCardContent = ({ clientSecret, amount }: CreditCardPageProps) => {
  const { paymentGateway } = useConfigs();
  const { paymentGatewayType } = paymentGateway;
  const { setAmount } = usePaymentLayout();

  useEffect(() => {
    setAmount(amount);
  }, [amount, setAmount]);

  if (paymentGatewayType === 'stripe') {
    return <StripePayment clientSecret={clientSecret!} />;
  }

  return <AciPayment />;
};

const CreditCard: NextPageWithLayout<CreditCardPageProps> = props => <CreditCardContent {...props} />;

CreditCard.getLayout = page => <PaymentLayout title="Credit Card Payment">{page}</PaymentLayout>;

export default CreditCard;
