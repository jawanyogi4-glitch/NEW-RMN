import { SspStatusType, SupplySidePlatform, SupplySidePlatformInput } from 'types';
import { SSPFormInput } from './ssp.interface';

export const SSPSiteDefaultValue = {
  siteAddress: '',
  platform: '',
  assignedSiteIds: [],
};

export const SSPFormInitialValues: SSPFormInput = {
  sspName: '',
  sspApi: [],
  status: SspStatusType.Active,
  dealType: '',
  publisherId: '',
  siteId: [SSPSiteDefaultValue],
};

export const getSSPInputInitialValue = (ssp?: Partial<SupplySidePlatform>): SSPFormInput => {
  return {
    ...SSPFormInitialValues,
    sspName: ssp?.sspName ?? SSPFormInitialValues.sspName,
    sspApi: ssp?.sspApi?.filter((api): api is string => typeof api === 'string') ?? SSPFormInitialValues.sspApi,
    status: ssp?.status ?? SSPFormInitialValues.status,
    dealType: ssp?.dealType ?? SSPFormInitialValues.dealType,
    publisherId: ssp?.publisherId ?? SSPFormInitialValues.publisherId,
    siteId: ssp?.siteId?.length ? ssp.siteId.map(({ __typename, ...rest }) => rest) : SSPFormInitialValues.siteId,
  };
};

export const createSSPInputPayload = (values: SSPFormInput): SupplySidePlatformInput => {
  const payload = {
    dealType: values.dealType,
    siteId: values.siteId,
    status: values.status,
    type: values.sspName,
    publisherId: values.publisherId,
  };
  if (!payload.publisherId) {
    delete payload.publisherId;
  }
  return payload;
};
