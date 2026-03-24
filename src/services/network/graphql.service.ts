import {
  ApolloClient,
  ApolloLink,
  createHttpLink,
  DefaultOptions,
  from,
  InMemoryCache,
  Observable,
} from '@apollo/client';
import { GraphQLFormattedError } from 'graphql';
import { onError } from '@apollo/client/link/error';
import { ErrorType } from 'types';
import { showLoader, showMessage } from '@/redux/actions';
import ROUTES from '@/common/routes';
import { getStore } from '@/redux/store';
import { getAppBaseUrl, windowRedirection } from '@/common/helpers';

const httpLink = createHttpLink({
  uri: `${getAppBaseUrl()}/api/graphql`,
});

const loadingLink = new ApolloLink((operation, forward) => {
  const isSilent = operation.getContext().silent;
  const isLoading = getStore()?.getState().common.loader;
  return new Observable(observer => {
    if (!isSilent) {
      showLoader(true);
    }
    forward(operation).subscribe({
      next: result => {
        if (isLoading || !isSilent) {
          showLoader(false);
        }

        observer?.next(result);
      },
      error: error => {
        if (isLoading || !isSilent) {
          showLoader(false);
        }
        observer?.error(error);
      },
      complete: () => {
        if (isLoading || !isSilent) {
          showLoader(false);
        }
        observer.complete();
      },
    });
  });
});

const logoutLink = onError(({ graphQLErrors, operation, forward }) => {
  const firstGraphqlError = graphQLErrors?.[0] as GraphQLFormattedError;
  const isTokenExpired =
    firstGraphqlError?.message?.toLowerCase()?.includes('invalid token') ||
    firstGraphqlError?.message?.toLowerCase()?.includes('token expired') ||
    firstGraphqlError?.message?.toLowerCase()?.includes('auth header must not be null');

  if (isTokenExpired) {
    showMessage('Session Expired, please login again to continue.');
    windowRedirection(ROUTES.AUTH.LOGOUT);
    return undefined;
  }

  const isUnAuthorized = firstGraphqlError?.extensions?.classification === ErrorType.Unauthorized;

  if (isUnAuthorized) {
    showMessage(`${graphQLErrors?.[0]?.message}`);
    windowRedirection(ROUTES.AUTH.LOGOUT);
    return undefined;
  }

  const isForbiddenError = firstGraphqlError?.extensions?.classification === ErrorType.Forbidden;

  if (isForbiddenError) {
    showMessage(`${graphQLErrors?.[0]?.message}`);
    windowRedirection(ROUTES.FORBIDDEN);
    return undefined;
  }

  const isNotFoundError = firstGraphqlError?.extensions?.classification === ErrorType.NotFound;

  if (isNotFoundError) {
    showMessage(`${graphQLErrors?.[0]?.message}`);
    windowRedirection(ROUTES.NOT_FOUND);
    return undefined;
  }

  if (graphQLErrors) {
    showMessage(`${graphQLErrors?.[0]?.message}`);
    return forward(operation);
  }
  return undefined;
});

const defaultOptions: DefaultOptions = {
  watchQuery: {
    fetchPolicy: 'no-cache',
    errorPolicy: 'ignore',
  },
  query: {
    fetchPolicy: 'no-cache',
    errorPolicy: 'all',
  },
};

const GRAPHQL_CLIENT = new ApolloClient({
  link: from([loadingLink, logoutLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions,
});

export default GRAPHQL_CLIENT;
