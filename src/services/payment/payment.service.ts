import { getAppBaseUrl } from "@/common/helpers";
import { HttpService } from "../network/http.service";

export type CreatePaymentIntentPayload = {
  amount: number;
  walletId: string;
  paymentMethodId: string;
};

export default class PaymentService extends HttpService {
  constructor() {
    super({
      baseUrl: getAppBaseUrl(),
    });
  }

  async createPaymentIntent(payload: CreatePaymentIntentPayload) {
    const response = await this.post('/api/stripe/create-payment-intent', {
      ...payload,
    });
    return response;
  }
}

