import { CarterInput, CarterRadioGroup, TabularAutocomplete } from 'shyftlabs-dsl';
import { useMemo, useState } from 'react';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { AdvertisersQueryVariables } from 'types';
import { unionBy } from 'lodash';
import useSWR from 'swr';
import { getIn, useFormikContext } from 'formik';
import Field from '@/components/field/field.component';
import { getAdvertiserSelect } from '@/modules/users/helper/user-column.helper';

import { isTrue } from '@/modules/reporting/helper/create-report.helper';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import useUser from '@/contexts/user-data/user-data.hook';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import styles from '../styles/integrate-ad-account.module.scss';
import { DspAccountFormInput } from '../helper/ad-account-form.types';
import { useAdAccountContext } from '../context/ad-account.provider';

const AdAccountForm = () => {
  const { channelCode, isEditingIntegrationAccount } = useAdAccountContext();
  const advertiserColumns = getAdvertiserSelect();
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const { user } = useUser();
  const [allUserList, setAllUserList] = useState<any[]>([]);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [advertiserFilters, setAdvertiserFilters] = useState<AdvertisersQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {
      userId: !user?.allowAllAdvertisers ? user?.id : undefined,
    },
    sort: '+name',
  });

  const { data: userData, isLoading } = useSWR(
    {
      key: 'getAllAdvertisers',
      advertiserFilters,
    },
    payload => advertiserService.getAllAdvertisers(payload.advertiserFilters, { silent: true }),
    {
      onSuccess: (res: any) => {
        const users = res?.data?.advertisers?.content?.map((item: any) => ({
          id: item.id,
          label: item.name,
          value: item.id,
        }));
        if (users?.length) {
          setAllUserList(prev => unionBy(prev, users, 'value'));
        }
      },
      onError: () => {
        setAllUserList([]);
      },
    },
  );

  const handleOptionChange = (option: any) => {
    setFieldValue('brandIds', option);
  };

  const handleNestedChange = (fieldName: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    if (fieldName.startsWith('metadata.')) {
      // Changed from metaData.
      const metaField = fieldName.split('.')[1];
      setFieldValue('metadata', {
        ...values.metadata,
        [metaField]: value,
      });
    } else {
      setFieldValue(fieldName, value);
    }
  };

  const { touched, errors, values, setFieldValue, setValues } = useFormikContext<DspAccountFormInput>();

  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const { data: sitemapConfig } = useSWR(
    { key: 'offsite-sitemap-config', channelCode },
    () =>
      dspChannelsService.findOffsiteSitemap(
        {
          page: 'INTEGRATION',
          filter: {
            dspCode: channelCode,
          },
        },
        { silent: true },
      ),
    { revalidateOnFocus: false },
  );

  const mappedFields = useMemo(() => {
    if (sitemapConfig && sitemapConfig.length > 0) {
      return sitemapConfig.map(config => {
        let fieldId = config.fieldValue;

        if (
          [
            'facebookPageId',
            'instagramAccountId',
            'yahooAdvertiserId',
            'snapAdAccount',
            'snapProfileId',
            'dv360AdvertiserId',
          ].includes(config.fieldValue || '')
        ) {
          fieldId = `metadata.${config.fieldValue}`;
        }

        return {
          id: fieldId || config.fieldValue || '',
          label: config.fieldName || 'Unknown Field',
          placeholder: `Enter ${config.fieldName || 'value'}`,
          disabled: isEditingIntegrationAccount && fieldId === 'adAccountId',
          optional:
            !config.isRequired || (isEditingIntegrationAccount && fieldId === 'adAccountSecret'),
        };
      });
    }

    return [];
  }, [isEditingIntegrationAccount, sitemapConfig, values?.isCarterAdAccount]);

  const getFieldValue = (id: string) => {
    if (
      isEditingIntegrationAccount &&
      values?.isCarterAdAccount &&
      id !== 'orgName' &&
      id !== 'seatId' &&
      id !== 'seatDescription'
    ) {
      return '*************';
    }
    if (id.startsWith('metadata.')) {
      return String(values.metadata?.[id.split('.')[1] as keyof typeof values.metadata] || '');
    }
    return values[id as keyof DspAccountFormInput] || '';
  };

  return (
    <div className={styles.form_container}>
      <div className={styles.content}>
        {mappedFields.map(({ id, label, placeholder, optional }) => (
          <Field
            key={id}
            label={label}
            fullWidth
            required={!optional}
            errorMessage={getIn(touched, id) && getIn(errors, id)}
          >
            <CarterInput
              id={id}
              type={id === 'adAccountSecret' ? (isPasswordVisible ? 'text' : 'password') : 'text'}
              value={getFieldValue(id) as string}
              disabled={
                isEditingIntegrationAccount &&
                values?.isCarterAdAccount &&
                id !== 'seatId' &&
                id !== 'seatDescription'
              }
              onChange={handleNestedChange(id)}
              placeholder={placeholder}
              iconProps={
                id === 'adAccountSecret'
                  ? {
                      end: [
                        {
                          onAction: () => setIsPasswordVisible(!isPasswordVisible),
                          icon: isPasswordVisible ? <EyeIcon /> : <EyeOffIcon />,
                        },
                      ],
                    }
                  : undefined
              }
            />
          </Field>
        ))}
      </div>
      <Field label="Advertiser Access" required>
        <CarterRadioGroup
          value={values.allowAllBrands ? 'true' : 'false'}
          onValueChange={val => {
            setValues(preValues => ({
              ...preValues,
              allowAllBrands: isTrue(val),
              brandIds: [],
            }));
          }}
          options={[
            { label: 'Allow access to all Advertisers', value: 'true' },
            {
              label: 'Allow access to specific Advertisers',
              value: 'false',
            },
          ]}
          radioFirst={true}
          // disabled={!hasEditPermission}
          textProps={{
            fontSize: '14px',
            fontWeight: '500',
            color: '#1F2B33',
          }}
        />
        {!values.allowAllBrands && (
          <div className={styles.input_container}>
            <TabularAutocomplete
              inputProps={{
                placeholder: 'Search Brands',
                // disabled: !hasEditPermission,
              }}
              showHeader={false}
              handleSearch={val => {
                setAllUserList([]);
                setAdvertiserFilters(prev => ({
                  ...prev,
                  page: 1,
                  filters: {
                    ...prev.filters,
                    name: val,
                  },
                }));
              }}
              onScroll={() => {
                setAdvertiserFilters(prev => ({
                  ...prev,
                  page: (prev.page ?? 1) + 1,
                }));
              }}
              labelKey="label"
              selectedOptions={values.brandIds || []}
              enableRowSelection
              loading={isLoading}
              onSelectionChange={handleOptionChange}
              hasNextPage={Number(userData?.data?.advertisers?.totalCount) > allUserList.length}
              options={allUserList}
              columns={advertiserColumns}
            />
            {errors.brandIds && touched.brandIds && <p className={styles.error}>{errors.brandIds}</p>}
          </div>
        )}
      </Field>
    </div>
  );
};

export default AdAccountForm;
