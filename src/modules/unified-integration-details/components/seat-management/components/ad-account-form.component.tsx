import { TextField, RadioGroup, Select } from 'carter-dsl';
import { useMemo, useState } from 'react';
import { EyeIcon, EyeOffIcon, SearchIcon } from 'lucide-react';
import { AdvertisersQueryVariables } from 'types';
import { unionBy } from 'lodash';
import useSWR from 'swr';
import { getIn, useFormikContext } from 'formik';
import Field from '@/components/field/field.component';
import { isTrue } from '@/modules/reporting/helper/create-report.helper';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import useUser from '@/contexts/user-data/user-data.hook';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import styles from '../seat-management.module.scss';
import { DspAccountFormInput } from '../../../helper/ad-account-form.types';

type BrandOption = { id: string; label: string; value: string };

interface AdAccountFormProps {
  channelCode: string;
  isEditingIntegrationAccount: boolean;
}

const AdAccountForm = ({ channelCode, isEditingIntegrationAccount }: AdAccountFormProps) => {
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const { user } = useUser();
  const [allUserList, setAllUserList] = useState<BrandOption[]>([]);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [advertiserFilters, setAdvertiserFilters] = useState<AdvertisersQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {
      userId: !user?.allowAllAdvertisers ? user?.id : undefined,
    },
    sort: '+name',
  });

  const { touched, errors, values, setFieldValue, setValues } = useFormikContext<DspAccountFormInput>();
  const allowSpecificAdvertisers = !values.allowAllBrands;

  const { data: userData, isLoading } = useSWR(
    allowSpecificAdvertisers
      ? {
          key: 'getAllAdvertisers',
          advertiserFilters,
        }
      : null,
    payload => advertiserService.getAllAdvertisers(payload.advertiserFilters, { silent: true }),
    {
      onSuccess: (res: any) => {
        const users = res?.data?.advertisers?.content?.map((item: any) => ({
          id: String(item.id),
          label: item.name,
          value: String(item.id),
        })) as BrandOption[];
        if (users?.length) {
          setAllUserList(prev => unionBy(prev, users, 'value'));
        }
      },
      onError: () => {
        setAllUserList([]);
      },
    },
  );

  const handleBrandSelectionChange = (ids: string[]) => {
    const knownBrands = unionBy((values.brandIds as BrandOption[]) ?? [], allUserList, 'value');
    const selected = knownBrands.filter(item => ids.includes(String(item.value)));
    setFieldValue('brandIds', selected);
  };

  const handleNestedChange = (fieldName: string) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    if (fieldName.startsWith('metadata.')) {
      const metaField = fieldName.split('.')[1];
      setFieldValue('metadata', {
        ...values.metadata,
        [metaField]: value,
      });
    } else {
      setFieldValue(fieldName, value);
    }
  };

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
          optional: !config.isRequired || (isEditingIntegrationAccount && fieldId === 'adAccountSecret'),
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

  const brandSelectOptions = allUserList.map(item => ({
    value: String(item.value),
    label: item.label,
  }));

  const knownBrandOptions = ((values.brandIds as BrandOption[]) ?? []).map(item => ({
    value: String(item.value ?? item.id),
    label: item.label,
  }));

  const hasNextPage = Number(userData?.data?.advertisers?.totalCount) > allUserList.length;

  return (
    <div className={styles.form_container}>
      <div className={styles.content}>
        {mappedFields.map(({ id, label, placeholder, optional }) => {
          const isSecretField = id === 'adAccountSecret';
          const fieldType = isSecretField && !isPasswordVisible ? 'password' : 'text';

          return (
            <Field
              key={id}
              label={label}
              fullWidth
              required={!optional}
              errorMessage={getIn(touched, id) && getIn(errors, id)}
            >
              <TextField
                id={id}
                type={fieldType}
                value={getFieldValue(id) as string}
                maxLength={2560}
                disabled={
                  isEditingIntegrationAccount &&
                  values?.isCarterAdAccount &&
                  id !== 'seatId' &&
                  id !== 'seatDescription'
                }
                onChange={handleNestedChange(id)}
                placeholder={placeholder}
                trailingIcon={
                  isSecretField ? (
                    <button
                      type="button"
                      onClick={() => setIsPasswordVisible(prev => !prev)}
                      aria-label={isPasswordVisible ? 'Hide secret' : 'Show secret'}
                      className={styles.password_toggle}
                    >
                      {isPasswordVisible ? <EyeIcon size={16} /> : <EyeOffIcon size={16} />}
                    </button>
                  ) : undefined
                }
              />
            </Field>
          );
        })}
      </div>
      <Field label="Advertiser Access" required>
        <RadioGroup
          value={values.allowAllBrands ? 'true' : 'false'}
          onValueChange={val => {
            setAllUserList([]);
            setAdvertiserFilters(prev => ({
              ...prev,
              page: 1,
              filters: {
                ...prev.filters,
                name: undefined,
              },
            }));
            setValues(preValues => ({
              ...preValues,
              allowAllBrands: isTrue(val),
              brandIds: [],
            }));
          }}
          orientation="horizontal"
          variant="container"
          options={[
            { label: 'Allow access to all Advertisers', value: 'true' },
            {
              label: 'Allow access to specific Advertisers',
              value: 'false',
            },
          ]}
        />
        {allowSpecificAdvertisers && (
          <div className={styles.input_container}>
            <Select
              type="multi"
              label={{ label: 'Search Brands' }}
              placeholder="Select brands"
              leadingIcon={<SearchIcon size={16} />}
              value={((values.brandIds as BrandOption[]) ?? []).map(item => String(item.value ?? item.id))}
              knownOptions={knownBrandOptions}
              onValueChange={handleBrandSelectionChange}
              validationState={touched.brandIds && errors.brandIds ? 'error' : 'none'}
              helperText={touched.brandIds && errors.brandIds ? String(errors.brandIds) : undefined}
              // carter-dsl: SelectList conflicts with HTMLInputElement.list on TextFieldProps
              list={
                {
                  options: brandSelectOptions,
                  totalCount: Number(userData?.data?.advertisers?.totalCount) || allUserList.length,
                  loading: isLoading,
                  onSearch: (query: string) => {
                    setAllUserList([]);
                    setAdvertiserFilters(prev => ({
                      ...prev,
                      page: 1,
                      filters: {
                        ...prev.filters,
                        name: query || undefined,
                      },
                    }));
                  },
                  onLoadMore: hasNextPage
                    ? () => {
                        setAdvertiserFilters(prev => ({
                          ...prev,
                          page: (prev.page ?? 1) + 1,
                        }));
                      }
                    : undefined,
                } as never
              }
            />
          </div>
        )}
      </Field>
    </div>
  );
};

export default AdAccountForm;
