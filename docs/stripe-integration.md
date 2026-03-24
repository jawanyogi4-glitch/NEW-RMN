# Stripe Integration Documentation

## Overview

The RMN Dashboard integrates with Stripe for payment processing as an alternative to the ACI payment gateway. This integration allows users to add funds to their wallets using credit cards processed through Stripe.

## Environment Variables

To enable Stripe integration, set the following environment variables (Server side variable):

```
# Your Stripe secret key (starts with sk_test_ for test mode or sk_live_ for production)
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key
```

## Configuration

The application also supports configuration through Firebase Remote Config or AWS AppConfig. When using these services, ensure the following configuration values are set:

```json
{
   "paymentGateway": {
    "paymentGatewayType": "stripe",
    "creditCardEnabled": true,
    "aci": {
      "baseCSS": "https://int1-www.petco.com/assets-new/aci-payment/style.css",
      "baseJS": "https://int1-www.petco.com/assets-new/aci-payment/petco-aci-payment.umd.cjs",
      "overrideCSS": ""
    },
    "stripe": {
"stripePublicKey": "pk_test_51R6pon4ZYa6Sq9aA6f3EtXzlfS3XpKLjW7RfhfVOlZYGyi132dnXLzvSX6PSahLdrXifxdKWG5lHuviAXQMa9V9E00sjulrBqq"
    }
  }
}
```

## Implementation Details

### Client-side Integration

The Stripe Elements JavaScript library is used to create secure payment forms. The main component is located at:
`src/modules/wallet/components/stripe-payment.component.tsx`

### Server-side Integration

Payment intents are created through a serverless API endpoint:
`src/pages/api/stripe/create-payment-intent.ts`

### Payment Flow

1. User selects the "Add Funds" option in their wallet
2. User enters the amount they want to add
3. User is directed to the credit card payment page
4. The application determines which payment gateway to use based on configuration
5. For Stripe payments:
   - Stripe Elements form is rendered
   - User enters their card details
   - Client creates a payment method with Stripe Elements
   - Payment method and amount details are sent to the server
   - Server creates a payment intent with attached payment method
   - Client handles any additional authentication steps if required
   - Server confirms and processes the payment
   - User is redirected to completion page
6. Wallet balance is updated after successful payment

## Testing

For testing, use Stripe's test mode and test cards:
- 4242 4242 4242 4242: Successful payment
- 4000 0000 0000 0002: Card declined
- More test cards: https://stripe.com/docs/testing#cards

## Resources

- [Stripe API Documentation](https://stripe.com/docs/api)
- [Stripe Elements Documentation](https://stripe.com/docs/stripe-js)
- [Stripe Payment Intents Guide](https://stripe.com/docs/payments/payment-intents) 
