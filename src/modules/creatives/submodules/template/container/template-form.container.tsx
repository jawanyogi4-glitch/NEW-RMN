import {
  Button,
  carterColors,
  CarterInput,
  CarterRadioGroup,
  ColumnDef,
  createColumnHelper,
  TabularAutocomplete,
  Typography,
} from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import DOMPurify from 'dompurify';
import { StatusType, TemplateSize, Variable, VariableInput, SeatResponse, IabVariable, ChannelCode } from 'types';
import { useMemo, useState } from 'react';
import { useFormik } from 'formik';
import useSWR from 'swr';
import PageHeader from '@/components/page-header/page-header.component';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import Field from '@/components/field/field.component';
import usePlatform from '@/contexts/platform/platform.hook';
import { DEFAULT_HTML_EDITOR_VALUE, PlatformScope } from '@/common/constants';
import { TEMPLATE_SIZE } from '@/common/picker-options';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { Drawer } from '@/lib/material-ui';
import { getVariableColumns } from '@/modules/creatives/helper/creatives-column.helper';
import { carterBidderTemplateSchema, templateSchema } from '@/common/schemas/template-schema.yup';
import TemplateService from '@/services/template/template.service';
import VariableService from '@/services/variables/variables.service';
import OffsiteNativeCreativeService from '@/services/unified-creatives/offsite-native-ad.services';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import ROUTES from '@/common/routes';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { CampaignDestinationSection } from '@/modules/audiences/components/cohort/sections';
import VariableForm from '../component/variable-form.component';
import { appendStyleToHead, getStyleAndHTML } from '../helper/html-content.helper';
import HTMLEditor from '../component/html-editor.component';
import styles from '../styles/template-form.module.scss';

type TVariable = (VariableInput | Variable) & { id: string };

type TIabVariable = {
  id: string;
} & IabVariable;

type Channel = {
  code: ChannelCode;
  id: string;
  logoUrl: string;
  name: string;
  seatIds: any;
};

type TemplateFormType = {
  name: string;
  platformId: string;
  size: string;
  htmlCode: string;
  cssCode: string;
  status: StatusType;
  variables: Array<TVariable>;
  channels?: Array<Channel>;
  iabVariables?: Array<TIabVariable>;
};

const TemplateForm: NextPageWithLayout = () => {
  const router = useRouter();
  const platformList = usePlatform({ silent: true });

  const templateId = router.query.id as string;
  const variableColumns = getVariableColumns();

  const iabVariableColumns = useMemo(() => {
    const columnHelper = createColumnHelper<TIabVariable>();
    const columns: ColumnDef<TIabVariable, any>[] = [];
    columns.push(
      columnHelper.accessor('name', {
        header: 'Variable Name',
        cell: ({ getValue }) => <Typography>{getValue()}</Typography>,
      }),
      columnHelper.accessor('variable', {
        header: 'Variable',
        cell: ({ getValue }) => <Typography>{getValue()}</Typography>,
      }),
      columnHelper.accessor('category', {
        header: 'Field Type',
        cell: ({ getValue }) => <Typography>{getValue()}</Typography>,
      }),
    );
    return columns;
  }, []);

  const templateService = useMemo(() => new TemplateService(), []);
  const variableService = useMemo(() => new VariableService(), []);
  const offsiteNativeCreativeService = useMemo(() => new OffsiteNativeCreativeService(), []);
  const dspChannelsService = useMemo(() => new DSPChannelsService(), []);

  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);
  const [variableList, setVariableList] = useState<Array<TVariable>>([]);
  const [channelsList, setChannelsList] = useState<Array<SeatResponse>>([]);
  const [initialValues, setInitialValues] = useState<TemplateFormType>({
    name: '',
    platformId: '',
    size: TemplateSize.NativeDynamic,
    status: StatusType.Active,
    htmlCode: DEFAULT_HTML_EDITOR_VALUE,
    cssCode: '',
    variables: [],
    channels: [],
    iabVariables: [],
  });

  const { query } = router;

  const destinationParam = query.destination as string | undefined;

  const { permission } = useUser();
  const { enableCarterBidderTemplates } = useFeatureFlag();
  const { platformScope } = useAccountFeatures();

  const { enableSocialCampaign } = useFeatureFlag();
  const hasSocialCampaignAccess = enableSocialCampaign && !permission?.OFFSITE_CAMPAIGNS.noAccess;
  const enableDestinationSelection =
    enableCarterBidderTemplates && platformScope.both && hasSocialCampaignAccess && !templateId;

  const initialDestination = useMemo(() => {
    if (platformScope.both && enableCarterBidderTemplates) {
      return destinationParam === PlatformScope.OffSite ? PlatformScope.OffSite : PlatformScope.OnSite;
    }
    if (enableCarterBidderTemplates && platformScope.onsite) {
      return PlatformScope.OnSite;
    }
    return PlatformScope.OffSite;
  }, [enableCarterBidderTemplates, platformScope, destinationParam]);

  const [campaignDestination, setCampaignDestination] = useState<PlatformScope>(initialDestination);

  const { data: iabVariablesRaw, isValidating: _isIabVariablesLoading } = useSWR(
    campaignDestination === PlatformScope.OffSite ? 'iab-variables' : null,
    () => offsiteNativeCreativeService.getIabVariables({ silent: true }),
  );

  // Transform iabVariables to include id field for TabularAutocomplete
  const iabVariables = useMemo(() => {
    if (!iabVariablesRaw) return [];
    return iabVariablesRaw
      .filter((v): v is IabVariable => v !== null)
      .map(v => ({
        ...v,
        id: v.variable,
      })) as TIabVariable[];
  }, [iabVariablesRaw]);

  const { data: _channelList, isValidating: _isChannelsLoading } = useSWR(
    campaignDestination === PlatformScope.OffSite ? 'dsp-channels-for-template' : null,
    () => dspChannelsService.getSeats({ filters: {} }, { silent: true }),
    {
      onSuccess: response => {
        if (response && response.length > 0) {
          const channelMap = new Map();
          response.forEach(seatResponse => {
            if (seatResponse?.channelCode && !channelMap.has(seatResponse.channelCode)) {
              channelMap.set(seatResponse.channelCode, {
                channelCode: seatResponse.channelCode,
                channelName: seatResponse.channelName,
                logoUrl: seatResponse.logoUrl,
                seats: seatResponse.seats,
              });
            }
          });
          setChannelsList(Array.from(channelMap.values()));
        }
      },
    },
  );

  useSWR(
    templateId
      ? {
          key: destinationParam === 'offsite' ? 'offsite-template-by-id' : 'template-by-id',
          templateId,
          iabVariables,
        }
      : null,

    async ({ templateId }: { key: string; templateId: string; iabVariables: TIabVariable[] }) => {
      if (!templateId) {
        return undefined;
      }
      if (destinationParam === 'offsite') {
        return offsiteNativeCreativeService.getTemplateById({ id: templateId });
      } else {
        return templateService.getTemplateById({ id: templateId });
      }
    },

    {
      onSuccess: async res => {
        if (!res) return;

        const isOffsite = destinationParam === 'offsite';

        if (isOffsite) {
          // Type guard for offsite response
          const offsiteRes = res as {
            templateName?: string;
            channels?: Channel[];
            templateVariables?: Array<{ variable: string; [key: string]: any }>;
          };

          // Extract variable ids from template response
          const selectedVariableIds = offsiteRes?.templateVariables?.map(v => v.variable) ?? [];

          // Find matching iabVariables from the full list
          const selectedIabVariables =
            iabVariables.filter(iabVar => selectedVariableIds.includes(iabVar.variable)) ?? [];

          const data = {
            name: offsiteRes?.templateName ?? '',
            channels: offsiteRes.channels ?? [],
            iabVariables: selectedIabVariables,
          };

          setInitialValues(p => ({ ...p, ...data }));
          return;
        }

        // Onsite path - type guard for onsite response
        const onsiteRes = res as { templateById?: any };
        const template = onsiteRes.templateById;
        if (!template) return;

        const { html: htmlCode, css: cssCode } = getStyleAndHTML(template.htmlContent ?? '');

        const variablesRes = await variableService.getVariables({
          page: 1,
          pageSize: 100,
          filters: { templateId },
        });

        const variables = (variablesRes?.variables?.content as Array<Variable & { id: string }> | undefined) ?? [];

        if (variables.length) setVariableList(variables);

        setInitialValues(p => ({
          ...p,
          name: template.name ?? '',
          htmlCode: htmlCode || DEFAULT_HTML_EDITOR_VALUE,
          cssCode: cssCode || '',
          platformId: template.platformId ?? '',
          size: template.size ?? TemplateSize.NativeDynamic,
          variables,
        }));
      },
    },
  );

  const handleDrawerClose = () => {
    setIsDrawerVisible(false);
  };

  const handleAssetAdd = (variable: VariableInput) => {
    setVariableList(prev => prev.concat({ ...variable, id: variable.name }));
  };

  const onSubmit = async (values: TemplateFormType) => {
    try {
      // Handle offsite template creation and update
      if (campaignDestination === PlatformScope.OffSite) {
        const { name, channels, iabVariables } = values;

        if (!channels || channels.length === 0) {
          showAlert({ title: 'Please select at least one channel', variant: 'danger' });
          return;
        }

        if (!iabVariables || iabVariables.length === 0) {
          showAlert({ title: 'Please select at least one IAB variable', variant: 'danger' });
          return;
        }

        // Ensure img_main is included
        const hasImgMain = iabVariables.some(v => v.variable === 'img_main');
        let templateVariables = iabVariables.map(v => ({
          name: v.name,
          category: v.category,
          assetType: v.assetType,
          variable: v.variable,
        }));

        // If img_main is not included, add it from the IAB variables list
        if (!hasImgMain) {
          const imgMainVariable = iabVariables?.find(v => v?.variable === 'img_main');
          if (imgMainVariable) {
            templateVariables = [
              ...templateVariables,
              {
                name: imgMainVariable.name,
                category: imgMainVariable.category,
                assetType: imgMainVariable.assetType,
                variable: imgMainVariable.variable,
              },
            ];
          }
        }

        if (templateId && destinationParam === 'offsite') {
          // Update offsite template
          await offsiteNativeCreativeService.updateOffsiteTemplate({
            input: {
              id: templateId,
              templateName: name,
              channels: channels?.map(el => el?.code),
              templateVariables,
            },
          });

          showAlert({
            title: `"${name}" Offsite Template Updated Successfully`,
            variant: 'success',
          });
        } else {
          // Create offsite template
          const response = await offsiteNativeCreativeService.createOffsiteTemplate({
            input: {
              templateName: name,
              channels: channels?.map(el => el?.code),
              templateVariables,
            },
          });

          if (response?.id) {
            showAlert({
              title: `"${name}" Offsite Template Created Successfully`,
              variant: 'success',
            });
          }
        }

        router.replace({
          pathname: ROUTES.CREATIVE.BASE,
          query: {
            tab: 'offsite templates',
          },
        });
        return;
      }

      // Handle onsite template creation (existing logic)
      const { variables, cssCode, htmlCode, ...rest } = values;
      const template = {
        ...rest,
        htmlContent: appendStyleToHead(htmlCode, cssCode),
      };
      if (template.channels) {
        delete template.channels;
      }
      if (template.iabVariables) {
        delete template.iabVariables;
      }
      const createdVariables = variables.filter(item => !item.templateId).map(({ id: _id, ...rest }) => ({ ...rest }));
      if (templateId) {
        const deletedVariables =
          variableList
            .filter(item => !variables.some(variable => variable.id === item.id) && item.templateId)
            .map(item => ({ id: item.id ?? '' })) ?? [];
        const operations: Array<Promise<any>> = [
          templateService.updateTemplate({
            id: templateId,
            template,
          }),
        ];
        if (deletedVariables.length) {
          operations.push(variableService.deleteMultipleVariables(deletedVariables));
        }
        if (createdVariables.length) {
          operations.push(
            variableService.createMultipleVariables(
              createdVariables.map((item: any) => ({
                variable: {
                  ...item,
                  templateId,
                },
              })),
            ),
          );
        }
        await Promise.all(operations);
        showAlert({ title: `"${rest.name}" Template Updated Successfully`, variant: 'success' });
      } else {
        const response = await templateService.createTemplate({
          template,
        });
        const createdTemplateId = response.data?.createTemplate?.id;
        if (createdVariables?.length && createdTemplateId) {
          await variableService.createMultipleVariables(
            createdVariables.map((item: any) => ({
              variable: {
                ...item,
                templateId: createdTemplateId,
              },
            })),
          );
        }
        showAlert({
          title: `"${rest.name}" Template Created Successfully`,
          variant: 'success',
          testId: 'creative-template-success-message',
        });
      }
      router.replace({
        pathname: ROUTES.CREATIVE.BASE,
        query: {
          tab: 'templates',
        },
      });
    } catch (error) {
      logger.error(error);
      showAlert({
        title: 'Failed to create template',
        variant: 'danger',
      });
    }
  };

  const offsiteForm = useFormik<TemplateFormType>({
    initialValues,
    enableReinitialize: true,
    validationSchema: carterBidderTemplateSchema,
    onSubmit,
  });

  const onsiteForm = useFormik<TemplateFormType>({
    initialValues,
    enableReinitialize: true,
    validationSchema: templateSchema,
    onSubmit,
  });

  const { values, errors, touched, isValid, dirty, setFieldValue, handleChange, handleSubmit } =
    campaignDestination === PlatformScope.OffSite ? offsiteForm : onsiteForm;

  return (
    <form className={styles.container} onSubmit={handleSubmit}>
      <PageHeader
        showBackButton
        title={templateId ? 'Edit Template' : 'Create New Template'}
        ActionComponent={() => (
          <div className={styles.header_actions}>
            <Button variant="text-only" size="small" label="Discard" onClick={() => router.back()} />
            <Button
              variant="primary"
              size="small"
              type="submit"
              disabled={!isValid || !dirty}
              label={templateId ? 'Save Changes' : 'Submit'}
              data-testid={templateId ? 'creative-save-button' : 'creative-submit-button'}
            />
          </div>
        )}
      />
      <div className={styles.form_body}>
        <div className={styles.template_details}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Template Details
          </Typography>
          <Field label="Template Name" required errorMessage={touched.name && errors.name}>
            <CarterInput
              name="name"
              value={values.name}
              placeholder="Enter a name for template"
              onChange={handleChange}
              data-testid="creative-name-input"
            />
          </Field>
        </div>
        {enableDestinationSelection && (
          <CampaignDestinationSection
            value={campaignDestination}
            onChange={setCampaignDestination}
            section="Template"
            label="Template"
          />
        )}
        <div className={styles.template_configurations}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Template Configuration
          </Typography>
          {campaignDestination === PlatformScope.OffSite ? (
            <div className={styles.row_wrapper}>
              <div className={styles.configurations}>
                {channelsList.length > 0 && (
                  <Field label="Channels" required errorMessage={touched.channels && errors.channels}>
                    <div className={styles.channels_grid}>
                      {channelsList?.map(channel => {
                        const channelCode = channel?.channelCode;
                        if (!channelCode) return null;
                        const isSelected = values.channels?.map(el => el?.code).includes(channelCode as ChannelCode);
                        return (
                          <button
                            type="button"
                            key={channelCode}
                            className={`${styles.channel_card} ${isSelected ? styles.selected : ''}`}
                            onClick={() => {
                              const currentChannels = values.channels || [];

                              const isCurrentlySelected = currentChannels
                                .map(el => el?.code)
                                .includes(channelCode as ChannelCode);
                              const newChannels = isCurrentlySelected
                                ? currentChannels.filter(c => c.code !== channelCode)
                                : [
                                    ...currentChannels,
                                    {
                                      code: channelCode as ChannelCode,
                                      id: channel.channelCode || channelCode,
                                      logoUrl: channel.logoUrl || '',
                                      name: channel.channelName || '',
                                      seatIds: channel.seats,
                                    },
                                  ];
                              setFieldValue('channels', newChannels);
                            }}
                            data-testid={`channel-card-${channelCode}`}
                          >
                            <div className={styles.channel_content}>
                              {channel.logoUrl && (
                                <img
                                  src={channel.logoUrl}
                                  alt={channel.channelName || 'Channel'}
                                  className={styles.channel_logo}
                                />
                              )}
                              <Typography variant="body-semibold" color={carterColors['text-800']}>
                                {channel.channelName}
                              </Typography>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </Field>
                )}

                <Field label="Variables to include in your template" required errorMessage={errors.iabVariables}>
                  <TabularAutocomplete
                    options={(iabVariables ?? []).filter((v): v is TIabVariable => v !== null)}
                    columns={iabVariableColumns}
                    selectedOptions={values.iabVariables || []}
                    enableRowSelection
                    mode="multiple"
                    onSelectionChange={items => setFieldValue('iabVariables', items)}
                  />
                </Field>
              </div>
            </div>
          ) : (
            <div className={styles.row_wrapper}>
              <div className={styles.configurations}>
                <Field label="Platform" required errorMessage={touched.platformId && errors.platformId}>
                  <CarterRadioGroup
                    options={platformList}
                    value={values.platformId}
                    radioFirst
                    textProps={{
                      fontSize: '14px',
                      fontWeight: '500',
                      color: carterColors['text-900'],
                    }}
                    onValueChange={value => {
                      setFieldValue('platformId', value);
                    }}
                  />
                </Field>
                <Field label="Size" required errorMessage={touched.size && errors.size}>
                  <CarterRadioGroup
                    value={values.size}
                    radioFirst
                    textProps={{
                      fontSize: '14px',
                      fontWeight: '500',
                      color: carterColors['text-900'],
                    }}
                    onValueChange={newValue => setFieldValue('size', newValue)}
                    options={TEMPLATE_SIZE}
                  />
                </Field>
                <Field
                  label="Variables to include in your template"
                  RightComponent={() => (
                    <Button
                      variant="text-only"
                      label="Create New Variable"
                      size="small"
                      onClick={() => setIsDrawerVisible(true)}
                    />
                  )}
                  errorMessage={errors.variables}
                >
                  <TabularAutocomplete
                    options={variableList}
                    columns={variableColumns as any}
                    selectedOptions={values.variables}
                    enableRowSelection
                    onSelectionChange={items => setFieldValue('variables', items)}
                  />
                </Field>
                <Field label="Style your template" errorMessage={errors.htmlCode || errors.cssCode}>
                  <HTMLEditor htmlCode={values.htmlCode} cssCode={values.cssCode} handleChange={setFieldValue} />
                </Field>
              </div>
              <div className={styles.preview}>
                <Typography textAlign="center">Template Preview</Typography>
                {values.htmlCode !== DEFAULT_HTML_EDITOR_VALUE || values.cssCode ? (
                  <iframe
                    className={styles.content}
                    srcDoc={DOMPurify.sanitize(appendStyleToHead(values.htmlCode, values.cssCode))}
                    title="Template Preview"
                  />
                ) : (
                  <NoDataPlaceholder
                    className={styles.content}
                    title="Upload Creatives to preview Ad"
                    description="You will see the Ad Preview here"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      <Drawer open={isDrawerVisible} anchor="right" onClose={handleDrawerClose}>
        <VariableForm onClose={handleDrawerClose} onAssetAdd={handleAssetAdd} />
      </Drawer>
    </form>
  );
};

TemplateForm.getLayout = page => <InternalLayout head={{ title: 'Template Form' }}>{page}</InternalLayout>;

export default TemplateForm;
