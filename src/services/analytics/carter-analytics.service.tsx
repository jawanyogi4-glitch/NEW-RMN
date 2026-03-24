import { User } from 'types';
import environments from '@/common/environments';

export default class CarterAnalyticsService {
  private static initialized = false;
  private static carter: any = null;

  static async initialize(user?: User) {
    if (!this.initialized && environments.TRACKINGS_ENABLED && typeof window !== 'undefined' && user) {
      try {
        // Dynamically import only in browser
        const { CarterAnalytics } = await import('@carter-rmn/cpix-js');

        // Use the provided singleton
        this.carter = CarterAnalytics;
        await this.carter.initialize([
          {
            client_id: environments.CARTER_CLIENT_ID,
            options: {
              debug: environments.APP_ENV === 'dev',
              tracker_server_url: environments.CARTER_TRACKER_URL,
              session_expiry_days: 14,
              user_properties: {
                user_id: user?.id,
                user_email: user?.email,
                app_name: 'rmn-dashboard',
                environment: environments.APP_ENV,
              },
            },
          },
        ]);

        this.initialized = true;
      } catch (error) {
        console.error('Failed to initialize Carter Analytics:', error);
      }
    }
  }

  static async trackEvent(eventName: string, properties: Record<string, any>) {
    if (!this.initialized || !this.carter) {
      console.error('CarterAnalyticsService not initialized. Call initialize first.');
      return;
    } else {
      this.carter.publish({
        event: eventName,
        event_properties: properties,
      });
    }
  }
}
