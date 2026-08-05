import { GetServerSideProps } from 'next';
import { parse } from 'cookie';
import CreditCardPayment from '@/modules/wallets/forms/payment-form/payment-form.component';
import ROUTES from '@/common/routes';
import { STRIPE_SESSION_COOKIE } from '@/pages/api/stripe/create-payment-intent';

export type CreditCardPageProps = {
  clientSecret: string | null;
  amount: string;
  walletId: string;
};

export const getServerSideProps: GetServerSideProps<CreditCardPageProps> = async ({ req }) => {
  const cookies = parse(req.headers.cookie || '');
  const raw = cookies[STRIPE_SESSION_COOKIE];

  if (!raw) return { redirect: { destination: ROUTES.WALLET.BASE, permanent: false } };

  try {
    const session = JSON.parse(raw);
    return {
      props: {
        clientSecret: session.clientSecret ?? null,
        amount: String(session.amount ?? '0'),
        walletId: String(session.walletId ?? ''),
      },
    };
  } catch {
    return { redirect: { destination: ROUTES.WALLET.BASE, permanent: false } };
  }
};

export default CreditCardPayment;
