import { useState, useEffect, useCallback } from 'react';
import logger from '@/common/logger';
import { showAlert } from '@/redux/actions';
import { AlertVariant } from '@/contexts/alert/alert.provider';

// Types
export interface FacebookAuthResponse {
  accessToken: string;
  userID: string;
}

interface UseFacebookAuthOptions {
  appId: string;
  version?: string;
  scope?: string;
  onLoginSuccess?: (authResponse: FacebookAuthResponse) => void;
  onLoginFailure?: (error?: any) => void;
}

interface FacebookAuthState {
  isInitialized: boolean;
  isLoading: boolean;
  authResponse: FacebookAuthResponse | null;
  error: Error | null;
}

declare global {
  interface Window {
    FB: any;
    fbAsyncInit: () => void;
  }
}

/**
 * Custom hook to handle Facebook SDK initialization and login
 */
export const useFacebookAuth = ({
  appId,
  version = 'v20.0',
  scope,
  onLoginSuccess,
  onLoginFailure,
}: UseFacebookAuthOptions) => {
  const [state, setState] = useState<FacebookAuthState>({
    isInitialized: false,
    isLoading: false,
    authResponse: null,
    error: null,
  });

  /**
   * Load and initialize Facebook SDK
   */
  useEffect(() => {
    // Define the async init function
    const initFB = () => {
      return new Promise<void>(resolve => {
        window.fbAsyncInit = function () {
          window.FB.init({
            appId,
            cookie: true,
            xfbml: true,
            version,
          });

          window.FB.AppEvents.logPageView();
          setState(prev => ({ ...prev, isInitialized: true }));
          logger.info('Facebook SDK initialized successfully');
          resolve();
        };

        // Load the SDK if not already loaded
        if (!document.getElementById('facebook-jssdk')) {
          const script = document.createElement('script');
          script.id = 'facebook-jssdk';
          script.src = 'https://connect.facebook.net/en_US/sdk.js';
          script.async = true;
          script.defer = true;
          document.body.appendChild(script);
        } else if (window.FB) {
          // If script exists and FB is already defined
          window.FB.init({
            appId,
            cookie: true,
            xfbml: true,
            version,
          });
          setState(prev => ({ ...prev, isInitialized: true }));
          logger.info('Facebook SDK already loaded and now initialized');
          resolve();
        }
      });
    };

    initFB().catch(error => {
      logger.error('Failed to initialize Facebook SDK', error);
      setState(prev => ({ ...prev, error: new Error('Failed to initialize Facebook SDK') }));
    });

    // Cleanup function
    return () => {
      // Reset fbAsyncInit to prevent issues on unmount
      if (window.fbAsyncInit) {
        window.fbAsyncInit = () => {};
      }
    };
  }, [appId, version]);

  /**
   * Handle Facebook Login
   */
  const login = useCallback(() => {
    // Explicit check for FB object
    if (!window.FB) {
      showAlert({
        title: 'Facebook SDK is not loaded. Please refresh the page and try again.',
        variant: AlertVariant.WARNING,
      });
      return;
    }

    // Check if initialized
    if (!state.isInitialized) {
      showAlert({
        title: 'Facebook SDK is still initializing. Please try again in a moment.',
        variant: AlertVariant.INFO,
      });
      return;
    }

    setState(prev => ({ ...prev, isLoading: true }));

    try {
      window.FB.login(
        function (response: { authResponse?: { accessToken: string; userID: string }; status?: string; error?: any }) {
          if (response?.authResponse) {
            const authData = {
              accessToken: response.authResponse.accessToken,
              userID: response.authResponse.userID,
            };

            setState(prev => ({
              ...prev,
              isLoading: false,
              authResponse: authData,
              error: null,
            }));

            if (onLoginSuccess) {
              onLoginSuccess(authData);
            }
          } else {
            // User cancelled login or did not authorize
            logger.warn('Facebook login', 'User cancelled login or did not fully authorize');

            setState(prev => ({
              ...prev,
              isLoading: false,
              error: new Error('Facebook login was cancelled or not completed'),
            }));

            if (onLoginFailure) {
              onLoginFailure();
            } else {
              showAlert({
                title: 'Facebook login was cancelled or not completed',
                variant: AlertVariant.INFO,
              });
            }
          }
        },
        { scope },
      );
    } catch (error) {
      logger.error('Error during FB.login call', error);
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: new Error('Error during Facebook login'),
      }));

      if (onLoginFailure) {
        onLoginFailure(error);
      } else {
        showAlert({
          title: 'Error during Facebook login',
          variant: 'danger',
        });
      }
    }
  }, [state.isInitialized, scope, onLoginSuccess, onLoginFailure]);

  /**
   * Logout from Facebook
   */
  const logout = useCallback(() => {
    if (!state.isInitialized || !window.FB) return;

    window.FB.logout((_response: any) => {
      setState(prev => ({
        ...prev,
        authResponse: null,
      }));
      logger.info('User logged out from Facebook');
    });
  }, [state.isInitialized]);

  return {
    isInitialized: state.isInitialized,
    isLoading: state.isLoading,
    authResponse: state.authResponse,
    error: state.error,
    login,
    logout,
  };
};

export default useFacebookAuth;
