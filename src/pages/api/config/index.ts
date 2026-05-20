// Next.js API route support: https://nextjs.org/docs/api-routes/introduction
import { Buffer } from 'buffer';
import type { NextApiRequest, NextApiResponse } from 'next';
import {
  AppConfigDataClient,
  GetLatestConfigurationCommand,
  GetLatestConfigurationCommandInput,
  StartConfigurationSessionCommand,
} from '@aws-sdk/client-appconfigdata';
import { credential } from 'firebase-admin';
import { App, applicationDefault, getApps, initializeApp, ServiceAccount } from 'firebase-admin/app';
import { getRemoteConfig, RemoteConfig, ServerConfig, ServerTemplate } from 'firebase-admin/remote-config';

import { merge } from 'lodash';
import { CloudENV } from '@/models/infra.model';
import logger from '@/common/logger';
import { defaultConfigs, IFirebaseRemoteConfig } from '@/common/constants';
import localAppConfig from './local-configs.json';
const appConfigClient = new AppConfigDataClient({
  region: process.env.AWS_REGION || 'DEFAULT_REGION',
});

const isFirebaseRemoteConfigNotFoundError = (err: unknown) =>
  typeof err === 'object' &&
  err !== null &&
  'errorInfo' in err &&
  typeof (err as { errorInfo?: { code?: string } }).errorInfo?.code === 'string' &&
  (err as { errorInfo?: { code?: string } }).errorInfo?.code === 'remote-config/not-found';

const parseRemoteConfigsValue = (value: string) => {
  try {
    const parsedValue = JSON.parse(value);
    if (typeof parsedValue === 'object' && parsedValue !== null) {
      return parsedValue;
    }
  } catch (error) {
    logger.error('Failed to parse Firebase Remote Config "configs" JSON');
    logger.error(error);
  }

  return null;
};

const resolveFirebaseConfigsPayload = (remoteConfigs: unknown) => {
  if (!remoteConfigs || typeof remoteConfigs !== 'object') {
    return null;
  }

  const configsPayload = (remoteConfigs as { configs?: unknown }).configs;
  if (configsPayload && typeof configsPayload === 'object') {
    return configsPayload as IFirebaseRemoteConfig['configs'];
  }

  return remoteConfigs as IFirebaseRemoteConfig['configs'];
};

const getConfigurationToken = async (): Promise<GetLatestConfigurationCommandInput> => {
  const input = {
    ApplicationIdentifier: process.env.AWS_APP_CONFIG_APPLICATION_ID,
    EnvironmentIdentifier: process.env.AWS_APP_CONFIG_ENVIRONMENT_ID || '',
    ConfigurationProfileIdentifier: process.env.AWS_APP_CONFIG_CONFIGURATION || '',
  };
  const params = {
    Application: process.env.AWS_APP_CONFIG_APPLICATION_ID || '',
    Environment: process.env.AWS_APP_CONFIG_ENVIRONMENT_ID || '',
    Configuration: process.env.AWS_APP_CONFIG_CONFIGURATION || '',
    ConfigurationToken: '', // Add the ConfigurationToken property here
  };
  const command = new StartConfigurationSessionCommand(input);
  const response = await appConfigClient
    .send(command)
    .then(res => {
      params.ConfigurationToken = res?.InitialConfigurationToken || '';
      return params;
    })
    .catch(err => {
      logger.error('Error getting configuration from AppConfig');
      logger.error(err);
      return null;
    });
  return response as GetLatestConfigurationCommandInput;
};

const getAwsAppConfig = async () => {
  try {
    //Getting app config from AWS
    const params = await getConfigurationToken();
    if (!params) {
      return {};
    }
    const command = new GetLatestConfigurationCommand(params);

    const configs = await appConfigClient.send(command).then(response => {
      if (response.Configuration) {
        return JSON.parse(Buffer.from(response.Configuration).toString('utf8'));
      }
      return {};
    });
    return configs;
  } catch (err) {
    logger.error('Error while getting configuration from AWS AppConfig');
    logger.error(err);
    return {};
  }
};

//helper for getting firebase remote config
const getFirebaseRemoteConfig = async () => {
  const appConfig: IFirebaseRemoteConfig = { configs: {} as IFirebaseRemoteConfig['configs'] };
  let remoteConfig: RemoteConfig | null = null;
  try {
    const useLocalServiceAccount =
      process.env.NODE_ENV === 'development' || process.env.USE_LOCAL_FIREBASE_SERVICE_ACCOUNT === 'true';

    const firebaseApp: App =
      getApps()[0] ||
      initializeApp({
        credential: useLocalServiceAccount ? credential.cert(require('../../../../.secrets/gcp-service-account.json') as ServiceAccount) : applicationDefault(),
        projectId: process.env.GCP_PROJECT_ID,
      });

    remoteConfig = getRemoteConfig(firebaseApp);

    const firebaseDefaultValues: any = {
      ...defaultConfigs,
    };

    const template: ServerTemplate = await remoteConfig.getServerTemplate({
      defaultConfig: {
        //Defining default params
        ...firebaseDefaultValues,
      },
    });

    await template.load();
    const serverConfig: ServerConfig = template.evaluate();
    const remoteConfigs = parseRemoteConfigsValue(serverConfig.getValue('configs').asString());
    const resolvedServerConfigs = resolveFirebaseConfigsPayload(remoteConfigs);
    if (resolvedServerConfigs) {
      appConfig.configs = resolvedServerConfigs;
    }

    return appConfig;
  } catch (err) {
    if (isFirebaseRemoteConfigNotFoundError(err)) {
      try {
        if (!remoteConfig) {
          throw new Error('Firebase Remote Config client is not initialized');
        }

        const template = await (remoteConfig as any).getTemplate();
        const clientTemplateValue = template?.parameters?.configs?.defaultValue?.value;

        if (typeof clientTemplateValue === 'string') {
          const remoteConfigs = parseRemoteConfigsValue(clientTemplateValue);
          const resolvedClientConfigs = resolveFirebaseConfigsPayload(remoteConfigs);
          if (resolvedClientConfigs) {
            appConfig.configs = resolvedClientConfigs;
            logger.debug('Using Firebase client Remote Config template as fallback for server config.');
            return appConfig;
          }
        }

        logger.debug(
          'Firebase server template missing and no valid "configs" JSON found in client template. Falling back to default/local configuration.',
        );
      } catch (clientTemplateErr) {
        logger.warn(
          'Firebase server template missing and client template fallback failed. Falling back to default/local configuration.',
        );
        logger.error(clientTemplateErr);
      }
    } else {
      logger.error('Error while getting configuration from Firebase remote config');
      logger.error(err);
    }
  } finally {
    return appConfig;
  }
};

export default async function handler(_: NextApiRequest, res: NextApiResponse<Record<string, any>>) {
  let configs = defaultConfigs;

  switch (process.env.CLOUD_ENV?.toLowerCase()) {
    case CloudENV.AWS:
      const awsAppConfigs = await getAwsAppConfig();
      configs = merge(configs, awsAppConfigs);
      break;
    case CloudENV.GCP:
      //Getting app config from GCP (Firebase)
      const gcpAppConfigs = await getFirebaseRemoteConfig();
      configs = merge(configs, gcpAppConfigs.configs);
      break;

    case CloudENV.AZURE:
    //Getting app config from Azure
    default:
      configs = merge(configs, localAppConfig);
  }

  //Add stripe public key to configs if payment gateway type is stripe
  if (configs.paymentGateway.paymentGatewayType === 'stripe') {
    configs = merge(configs, {
      paymentGateway: {
        stripe: {
          stripePublicKey: process.env.STRIPE_PUBLIC_KEY,
        },
      },
    });
  }

  res.status(200).json(configs);
}
