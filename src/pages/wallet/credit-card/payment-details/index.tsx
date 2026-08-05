import { GetServerSideProps } from 'next';
import { parse } from 'cookie';
import PaymentDetails from '@/modules/wallets/payment/payment-details/payment-details.component';
import ROUTES from '@/common/routes';
import { STRIPE_SESSION_COOKIE } from '@/pages/api/stripe/create-payment-intent';

export type PaymentDetailsPageProps = {
  walletId: string;
};

export const getServerSideProps: GetServerSideProps<PaymentDetailsPageProps> = async ({ req }) => {
  const cookies = parse(req.headers.cookie || '');
  const raw = cookies[STRIPE_SESSION_COOKIE];

  if (!raw) return { redirect: { destination: ROUTES.WALLET.BASE, permanent: false } };

  try {
    const session = JSON.parse(raw);
    return {
      props: {
        walletId: String(session.walletId ?? ''),
      },
    };
  } catch {
    return { redirect: { destination: ROUTES.WALLET.BASE, permanent: false } };
  }
};

export default PaymentDetails;
