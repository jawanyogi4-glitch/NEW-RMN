import {
  Button,
  carterColors,
  CarterDrawer,
  CarterInput,
  CarterRadioGroup,
  CarterSwitch,
  TabularAutocomplete,
  Typography,
} from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import DOMPurify from 'dompurify';
import {
  ChannelCode,
  CreateOffsiteVariableMutationVariables,
  IabVariableCategory,
  LeadFieldCategory,
  OffsiteTemplateCardVariableType,
  OffsiteVariable,
  StatusType,
  TemplateSize,
  Variable,
  VariableInput,
} from 'types';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFormik } from 'formik';
import useSWR from 'swr';
import { BookUser } from 'lucide-react';
import { PlusIcon } from '@/lib/icons';
import PageHeader from '@/components/page-header/page-header.component';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import Field from '@/components/field/field.component';
import usePlatform from '@/contexts/platform/platform.hook';
import { DEFAULT_HTML_EDITOR_VALUE, PlatformScope } from '@/common/constants';
import { TEMPLATE_SIZE } from '@/common/picker-options';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { getVariableColumns } from '@/modules/creatives/helper/creatives-column.helper';
import { carterBidderTemplateSchema, templateSchema } from '@/common/schemas/template-schema.yup';
import TemplateService from '@/services/template/template.service';
import VariableService from '@/services/variables/variables.service';
import OffsiteNativeCreativeService from '@/services/unified-creatives/offsite-native-ad.services';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import ROUTES from '@/common/routes';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { CampaignDestinationSection } from '@/modules/creatives/submodules/template/component/campaign-destination/campaign-destination-section';
import FormHeaderSnippet from '@/modules/campaign-forms/ad-item/component/sections/common/form-header-snippet.component';
import {
  buildNativeTemplateAuthoringTabKeys,
  hydrateOffsiteNativeAuthoringFromTemplate,
  broadcastFeaturedVariablesToOtherGeneralTabs,
} from '@/modules/social-campaign-forms/creative/utils/native-cards-template.util';
import NativeTemplateVariableConfiguration, {
  CardTab,
  TabKey,
  withSequentialCardLabels,
} from '@/modules/creatives/submodules/template/component/native-template-variable-configuration.component';
import OffsiteNativeVariableForm from '../component/offsite-native-variable-form.component';
import OnsiteTemplateVariableForm from '../component/onsite-template-variable-form.component';
import OffsiteTemplateConfiguration from '../component/offsite-template-configuration.component';
import { buildOffsiteEditSnapshot, offsiteEditSnapshotsEqual } from '../helper/offsite-edit-snapshot.helper';
import {
  buildOffsiteTemplateConfigByChannel,
  getAdTypeMediaKind,
  normalizePlacementAdByChannel,
  resolveTemplateAdMediaKind,
  type PerChannelSelection,
  type TemplateAdMediaKind,
} from '../helper/offsite-template-placement.helper';
import { appendStyleToHead, getStyleAndHTML } from '../helper/html-content.helper';
import {
  isNativeTemplateGeneralCardLimitExceeded,
  MAX_NATIVE_TEMPLATE_GENERAL_CARDS,
} from '../constants/template-form.constants';
import {
  applyMainAssetSelectionForMediaKind,
  buildOffsiteTemplateCardVariablePayload,
  generalTabsHaveMainAssetSelected,
  isLeadIabCategory,
  validateMainAssetSelectionForMediaKind,
  variableBelongsOnNativeTab,
} from '../helper/native-template-validation.helper';
import HTMLEditor from '../component/html-editor.component';
import styles from '../styles/template-form.module.scss';

type TVariable = (VariableInput | Variable) & { id: string };

type TOffsiteVariableRow = Omit<OffsiteVariable, 'createdAt' | 'updatedAt'> & {
  createdAt?: OffsiteVariable['createdAt'];
  updatedAt?: OffsiteVariable['updatedAt'];
  /** Derived key used throughout UI. */
  variable: string;
};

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
  iabVariables?: Array<TOffsiteVariableRow>;
};

type TemplateDrawerMode = 'onsite' | 'offsite-native';
type NativeTabKey = TabKey;

const DEFAULT_NATIVE_CARDS: CardTab[] = withSequentialCardLabels([{ key: 'featured', label: 'Featured' }]);

const TemplateForm: NextPageWithLayout = () => {
  const router = useRouter();
  const platformList = usePlatform({ silent: true });

  const templateId = router.query.id as string;
  const variableColumns = getVariableColumns();

  const templateService = useMemo(() => new TemplateService(), []);
  const variableService = useMemo(() => new VariableService(), []);
  const offsiteNativeCreativeService = useMemo(() => new OffsiteNativeCreativeService(), []);

  const [isDrawerVisible, setIsDrawerVisible] = useState<boolean>(false);
  const [drawerMode, setDrawerMode] = useState<TemplateDrawerMode>('onsite');
  const [drawerKey, setDrawerKey] = useState(0);
  const [createLeadForm, setCreateLeadForm] = useState(false);
  const [variableList, setVariableList] = useState<Array<TVariable>>([]);
  const [nativeActiveTabKey, setNativeActiveTabKey] = useState<NativeTabKey>('featured');
  const [nativeSelectedByTab, setNativeSelectedByTab] = useState<Record<string, string[]>>({ featured: [] });
  const [nativeCustomVariables, setNativeCustomVariables] = useState<TOffsiteVariableRow[]>([]);
  const [nativeConstraintValues, setNativeConstraintValues] = useState<Record<string, Record<string, number | string>>>(
    {},
  );
  const [nativeRequiredOverrides, setNativeRequiredOverrides] = useState<Record<string, Record<string, boolean>>>({});
  const [nativeCards, setNativeCards] = useState<CardTab[]>(DEFAULT_NATIVE_CARDS);
  const [placementAdByChannel, setPlacementAdByChannel] = useState<Record<string, PerChannelSelection>>({});
  const [offsiteEditBaseline, setOffsiteEditBaseline] = useState<ReturnType<typeof buildOffsiteEditSnapshot> | null>(
    null,
  );
  const [offsiteEditHydrationToken, setOffsiteEditHydrationToken] = useState(0);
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

  useEffect(() => {
    setOffsiteEditBaseline(null);
    setOffsiteEditHydrationToken(0);
    prevTemplateAdMediaKindRef.current = null;
  }, [templateId, destinationParam]);

  /** Needed for create + edit so `channelConfiguration` can store human-readable placement names for linked-placement chips. */
  const shouldLoadOffsitePlacementCatalog = campaignDestination === PlatformScope.OffSite;

  const { data: channelAdTypesRows, isLoading: isLoadingChannelAdTypes } = useSWR(
    shouldLoadOffsitePlacementCatalog ? { key: 'offsite-template-channel-ad-types-by-dsp' } : null,
    () => offsiteNativeCreativeService.getOffsiteTemplateChannelAdTypesByDsp({ silent: true }),
    { revalidateOnFocus: false },
  );

  const { data: constraintDefinitions } = useSWR(
    campaignDestination === PlatformScope.OffSite ? 'offsite-variable-constraints' : null,
    () => offsiteNativeCreativeService.getOffsiteVariableConstraints({ silent: true }),
  );

  const { data: iabVariablesGeneralRaw } = useSWR(
    campaignDestination === PlatformScope.OffSite ? 'offsite-iab-variables:GENERAL' : null,
    () => offsiteNativeCreativeService.getOffsiteVariables({ category: IabVariableCategory.General }, { silent: true }),
  );

  const { data: iabVariablesLeadRaw, mutate: mutateIabLeadVariables } = useSWR(
    campaignDestination === PlatformScope.OffSite ? 'offsite-iab-variables:LEAD' : null,
    () => offsiteNativeCreativeService.getOffsiteVariables({ category: IabVariableCategory.Lead }, { silent: true }),
  );

  const prevNativeActiveTabRef = useRef<NativeTabKey | null>(null);
  const prevTemplateAdMediaKindRef = useRef<TemplateAdMediaKind | null>(null);
  useEffect(() => {
    if (campaignDestination !== PlatformScope.OffSite || !createLeadForm) return;
    const prev = prevNativeActiveTabRef.current;
    prevNativeActiveTabRef.current = nativeActiveTabKey;
    if (nativeActiveTabKey === 'lead' && prev !== null && prev !== 'lead') {
      void mutateIabLeadVariables();
    }
  }, [campaignDestination, createLeadForm, nativeActiveTabKey, mutateIabLeadVariables]);

  // Transform iabVariables to include id field for TabularAutocomplete; merge Lead + General for all tabs / edit hydration.
  const iabVariables = useMemo(() => {
    if (campaignDestination !== PlatformScope.OffSite) return [];
    const byId = new Map<string, OffsiteVariable>();
    for (const v of [...(iabVariablesLeadRaw ?? []), ...(iabVariablesGeneralRaw ?? [])]) {
      if (v == null) continue;
      byId.set(v.id, v as OffsiteVariable);
    }
    return Array.from(byId.values()).map(
      (v): TOffsiteVariableRow => ({
        ...v,
        variable: v.placeholder,
      }),
    );
  }, [campaignDestination, iabVariablesLeadRaw, iabVariablesGeneralRaw]);

  /** Single row per id: custom-created variables also appear in `iabVariables` after SWR refetch. */
  const nativeIabCatalog = useMemo(() => {
    const byId = new Map<string, TOffsiteVariableRow>();
    for (const v of iabVariables) {
      if (v?.id) byId.set(v.id, v);
    }
    for (const v of nativeCustomVariables) {
      if (v?.id) byId.set(v.id, v);
    }
    return Array.from(byId.values());
  }, [iabVariables, nativeCustomVariables]);

  useSWR(
    templateId
      ? {
          key: destinationParam === 'offsite' ? 'offsite-template-by-id' : 'template-by-id',
          templateId,
          iabVariables,
        }
      : null,

    async ({ templateId }: { key: string; templateId: string; iabVariables: TOffsiteVariableRow[] }) => {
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
          const offsiteRes = res as {
            templateName?: string;
            channels?: Channel[];
            cards?: unknown;
            channelConfiguration?: unknown;
            templateVariables?: Array<{ variable: string; [key: string]: unknown }>;
          };

          const selectedVariableIds = offsiteRes?.templateVariables?.map(v => v.variable) ?? [];
          const selectedIabVariables =
            iabVariables.filter(iabVar => selectedVariableIds.includes(iabVar.variable)) ?? [];

          const data = {
            name: offsiteRes?.templateName ?? '',
            channels: offsiteRes.channels ?? [],
            iabVariables: selectedIabVariables,
          };

          setInitialValues(p => ({ ...p, ...data }));

          const hydrated = hydrateOffsiteNativeAuthoringFromTemplate(
            offsiteRes.cards,
            offsiteRes.channelConfiguration,
            iabVariables,
          );
          if (hydrated) {
            setNativeCards(hydrated.cards as CardTab[]);
            setNativeSelectedByTab(hydrated.selectedByTab);
            setNativeRequiredOverrides(hydrated.requiredOverrides);
            setNativeConstraintValues(hydrated.constraintValues);
            setCreateLeadForm(hydrated.createLeadForm);
            setPlacementAdByChannel(hydrated.placementAdByChannel);
            const firstTab = (hydrated.createLeadForm ? 'lead' : hydrated.cards[0]?.key ?? 'featured') as NativeTabKey;
            setNativeActiveTabKey(firstTab);
          }

          if (destinationParam === 'offsite' && templateId) {
            setOffsiteEditBaseline(null);
            setOffsiteEditHydrationToken(t => t + 1);
          }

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

  const handleAssetAdd = (variable: any) => {
    if (drawerMode === 'offsite-native') return;
    setVariableList(prev => prev.concat({ ...variable, id: variable.name }));
  };

  const handleCreateOffsiteVariable = async (input: {
    name: string;
    placeholder: string;
    variableGroup: IabVariableCategory;
    leadFieldCategory?: LeadFieldCategory;
    fieldType: OffsiteTemplateCardVariableType;
    isRequired: boolean;
    isMultiSelect?: boolean;
    isEditable?: boolean;
    mcqOptions?: string[];
    question?: string;
  }) => {
    const variables: CreateOffsiteVariableMutationVariables = {
      input: {
        name: input.name,
        placeholder: input.placeholder,
        category: input.variableGroup,
        leadFieldCategory: input.leadFieldCategory,
        assetType: input.fieldType,
        isRequired: input.isRequired,
        ...(input.fieldType === OffsiteTemplateCardVariableType.Mcq
          ? {
              isMultiSelect: input.isMultiSelect ?? false,
              isEditable: input.isEditable ?? true,
              mcqOptions: input.mcqOptions,
              question: input.question,
            }
          : {}),
      },
    };

    const created = await offsiteNativeCreativeService.createOffsiteVariable(variables, { silent: true });
    if (!created) return;

    const row: TOffsiteVariableRow = {
      ...created,
      variable: created.placeholder,
      isMultiSelect: created.isMultiSelect ?? false,
      mcqOptions: created.mcqOptions ?? undefined,
      question: created.question ?? undefined,
    };

    setNativeCustomVariables(prev => (prev.some(v => v.id === row.id) ? prev : prev.concat(row)));

    const isLeadVariable = isLeadIabCategory(created.category);
    if (isLeadVariable) {
      void mutateIabLeadVariables();
    }

    setNativeSelectedByTab(prev => {
      if (isLeadVariable) {
        if (nativeActiveTabKey !== 'lead' || !createLeadForm) return prev;
        const curr = prev.lead ?? [];
        const nextIds = curr.includes(row.id) ? curr : [...curr, row.id];
        return { ...prev, lead: nextIds };
      }
      if (nativeActiveTabKey === 'lead') return prev;
      if (nativeActiveTabKey === 'featured') {
        const curr = prev.featured ?? [];
        const nextIds = curr.includes(row.id) ? curr : [...curr, row.id];
        const nonFeaturedKeys = nativeCards.map(c => c.key).filter(k => k !== 'featured');
        return broadcastFeaturedVariablesToOtherGeneralTabs(prev, nonFeaturedKeys, nextIds);
      }
      const curr = prev[nativeActiveTabKey] ?? [];
      const nextIds = curr.includes(row.id) ? curr : [...curr, row.id];
      return { ...prev, [nativeActiveTabKey]: nextIds };
    });
    showAlert({ title: `${created.name} variable added`, variant: 'success' });
  };

  const onSubmit = async (values: TemplateFormType) => {
    try {
      // Handle offsite template creation and update
      if (campaignDestination === PlatformScope.OffSite) {
        const { name, channels } = values;

        if (!channels || channels.length === 0) {
          showAlert({ title: 'Please select at least one channel', variant: 'danger' });
          return;
        }

        const nativeVariableById = new Map(nativeIabCatalog.map(v => [v.id, v]));
        const selectedNativeVariableIds = Array.from(new Set(Object.values(nativeSelectedByTab).flat()));
        const selectedNativeVariables = selectedNativeVariableIds
          .map(id => nativeVariableById.get(id))
          .filter((v): v is TOffsiteVariableRow => Boolean(v));

        if (selectedNativeVariables.length === 0) {
          showAlert({ title: 'Please select at least one IAB variable', variant: 'danger' });
          return;
        }

        if (isNativeTemplateGeneralCardLimitExceeded(nativeCards)) {
          showAlert({
            title: `Maximum ${MAX_NATIVE_TEMPLATE_GENERAL_CARDS} cards allowed (including Featured). Lead Form is not counted.`,
            variant: 'danger',
          });
          return;
        }

        const templateMediaKind = resolveTemplateAdMediaKind(placementAdByChannel);
        if (!templateMediaKind) {
          showAlert({
            title: 'All channels must use the same ad type (Display or Video)',
            variant: 'danger',
          });
          return;
        }

        for (const ch of channels) {
          const sel = placementAdByChannel[ch.code];
          if (getAdTypeMediaKind(sel?.adType ?? '') !== templateMediaKind) {
            showAlert({
              title: 'All channels must use the same ad type (Display or Video)',
              variant: 'danger',
            });
            return;
          }
        }

        const orderedTabKeys = buildNativeTemplateAuthoringTabKeys(createLeadForm, nativeCards) as NativeTabKey[];
        const generalTabKeys = orderedTabKeys.filter(k => k !== 'lead');
        const mainAssetValidationError = validateMainAssetSelectionForMediaKind({
          selectedByTab: nativeSelectedByTab,
          generalTabKeys,
          catalog: nativeIabCatalog,
          kind: templateMediaKind,
        });
        if (mainAssetValidationError) {
          showAlert({ title: mainAssetValidationError, variant: 'danger' });
          return;
        }

        const cards = orderedTabKeys
          .map(tabKey => {
            const ids = Array.from(new Set(nativeSelectedByTab[tabKey] ?? []));
            const tabRequiredOverrides = nativeRequiredOverrides[tabKey] ?? {};
            const variables = ids
              .map(id => nativeVariableById.get(id))
              .filter((v): v is TOffsiteVariableRow => {
                if (!v) return false;
                return variableBelongsOnNativeTab(tabKey, v.category);
              })
              .map(v =>
                buildOffsiteTemplateCardVariablePayload(v, {
                  isRequired: tabRequiredOverrides[v.id] ?? false,
                  constraintValues: nativeConstraintValues[v.id],
                }),
              );
            return {
              formType: tabKey === 'lead' ? IabVariableCategory.Lead : IabVariableCategory.General,
              variables,
            };
          })
          .filter(c => c.variables.length > 0);

        const placementCatalogByCode = buildOffsiteTemplateConfigByChannel(channelAdTypesRows ?? []);

        const channelConfiguration = channels
          .map(ch => {
            const sel = placementAdByChannel[ch.code];
            if (!sel?.adType || !sel?.placement) return null;
            const cfg = placementCatalogByCode.get(ch.code);
            const placementLabel = cfg?.placements.find(p => p.value === sel.placement)?.label?.trim() ?? '';
            const dspName = typeof ch.name === 'string' ? ch.name.trim() : '';
            const dspLogo = typeof ch.logoUrl === 'string' ? ch.logoUrl.trim() : '';
            return {
              channelName: ch.code,
              adType: sel.adType,
              placementId: sel.placement,
              ...(placementLabel ? { placementName: placementLabel } : {}),
              ...(dspName ? { dspChannelName: dspName } : {}),
              ...(dspLogo ? { dspLogoUrl: dspLogo } : {}),
            };
          })
          .filter(
            (
              row,
            ): row is {
              channelName: ChannelCode;
              adType: string;
              placementId: string;
              placementName?: string;
              dspChannelName?: string;
              dspLogoUrl?: string;
            } => row !== null,
          );

        const baseInput = {
          templateName: name,
          channels: channels.map(el => el?.code),
          formType: createLeadForm ? IabVariableCategory.Lead : IabVariableCategory.General,
          enabled: true,
          cards,
          channelConfiguration,
        };

        if (templateId && destinationParam === 'offsite') {
          const response = await offsiteNativeCreativeService.updateOffsiteTemplate({
            input: {
              id: templateId,
              ...baseInput,
            },
          });

          if (response?.id) {
            showAlert({
              title: `"${name}" Unified Template Updated Successfully`,
              variant: 'success',
            });
            router.replace({
              pathname: ROUTES.CREATIVE.BASE,
              query: {
                tab: 'offsite templates',
              },
            });
          }
        } else {
          const response = await offsiteNativeCreativeService.createOffsiteTemplate({
            input: baseInput,
          });

          if (response?.id) {
            showAlert({
              title: `"${name}" Unified Template Created Successfully`,
              variant: 'success',
            });
            router.replace({
              pathname: ROUTES.CREATIVE.BASE,
              query: {
                tab: 'offsite templates',
              },
            });
          }
        }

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

  const { values, errors, touched, isValid, dirty, setFieldValue, handleChange, handleSubmit, submitCount } =
    campaignDestination === PlatformScope.OffSite ? offsiteForm : onsiteForm;

  const nativeTabKeys = useMemo<NativeTabKey[]>(
    () => buildNativeTemplateAuthoringTabKeys(createLeadForm, nativeCards) as NativeTabKey[],
    [createLeadForm, nativeCards],
  );

  const emptyTabKeys = useMemo(() => {
    const s = new Set<NativeTabKey>();
    for (const k of nativeTabKeys) {
      if (!(nativeSelectedByTab[k]?.length ?? 0)) s.add(k);
    }
    return s;
  }, [nativeTabKeys, nativeSelectedByTab]);

  const exceedsNativeCardLimit = isNativeTemplateGeneralCardLimitExceeded(nativeCards);
  const isNativeConfigValid = emptyTabKeys.size === 0 && !exceedsNativeCardLimit;
  const isOffsiteMode = campaignDestination === PlatformScope.OffSite;
  const isOffsiteEdit = Boolean(isOffsiteMode && templateId && destinationParam === 'offsite');

  const templateConfigByCode = useMemo(
    () => buildOffsiteTemplateConfigByChannel(channelAdTypesRows ?? []),
    [channelAdTypesRows],
  );

  const templateAdMediaKind = useMemo(
    () => resolveTemplateAdMediaKind(placementAdByChannel),
    [placementAdByChannel],
  );

  const generalTabKeys = useMemo(
    () => nativeTabKeys.filter(k => k !== 'lead'),
    [nativeTabKeys],
  );

  useEffect(() => {
    if (campaignDestination !== PlatformScope.OffSite || !templateAdMediaKind) return;
    if (!nativeIabCatalog.length || generalTabKeys.length === 0) return;

    const prevKind = prevTemplateAdMediaKindRef.current;
    const kindChanged = prevKind !== null && prevKind !== templateAdMediaKind;

    setNativeSelectedByTab(prev => {
      const alreadyHasMainAsset = generalTabsHaveMainAssetSelected({
        selectedByTab: prev,
        generalTabKeys,
        catalog: nativeIabCatalog,
      });

      // Ad type unchanged: keep manual choice (e.g. Video on a Display template).
      if (!kindChanged && (prevKind !== null || alreadyHasMainAsset)) {
        prevTemplateAdMediaKindRef.current = templateAdMediaKind;
        return prev;
      }

      prevTemplateAdMediaKindRef.current = templateAdMediaKind;

      const withMainAsset = applyMainAssetSelectionForMediaKind({
        selectedByTab: prev,
        generalTabKeys,
        catalog: nativeIabCatalog,
        kind: templateAdMediaKind,
      });
      const nonFeaturedKeys = nativeCards.map(c => c.key).filter(k => k !== 'featured');
      const featuredIds = withMainAsset.featured ?? [];
      const next = broadcastFeaturedVariablesToOtherGeneralTabs(withMainAsset, nonFeaturedKeys, featuredIds);

      const isUnchanged = generalTabKeys.every(k => {
        const prevIds = prev[k] ?? [];
        const nextIds = next[k] ?? [];
        if (prevIds.length !== nextIds.length) return false;
        const prevSet = new Set(prevIds);
        return nextIds.every(id => prevSet.has(id));
      });
      return isUnchanged ? prev : next;
    });
  }, [campaignDestination, templateAdMediaKind, generalTabKeys, nativeIabCatalog, nativeCards]);

  useEffect(() => {
    if (!isOffsiteEdit || offsiteEditHydrationToken === 0 || isLoadingChannelAdTypes) return;
    if (offsiteEditBaseline !== null) return;
    if (!(values.channels ?? []).length) return;

    const normalizedPlacement = normalizePlacementAdByChannel(
      placementAdByChannel,
      values.channels ?? [],
      templateConfigByCode,
    );

    if (normalizedPlacement !== placementAdByChannel) {
      setPlacementAdByChannel(normalizedPlacement);
      return;
    }

    setOffsiteEditBaseline(
      buildOffsiteEditSnapshot({
        name: values.name,
        channels: values.channels,
        createLeadForm,
        cards: nativeCards,
        selectedByTab: nativeSelectedByTab,
        requiredOverrides: nativeRequiredOverrides,
        constraintValues: nativeConstraintValues,
        placementAdByChannel: normalizedPlacement,
      }),
    );
  }, [
    isOffsiteEdit,
    offsiteEditHydrationToken,
    isLoadingChannelAdTypes,
    offsiteEditBaseline,
    templateConfigByCode,
    placementAdByChannel,
    values.name,
    values.channels,
    createLeadForm,
    nativeCards,
    nativeSelectedByTab,
    nativeRequiredOverrides,
    nativeConstraintValues,
  ]);

  const currentOffsiteEditSnapshot = useMemo(() => {
    if (!isOffsiteEdit) return null;
    return buildOffsiteEditSnapshot({
      name: values.name,
      channels: values.channels,
      createLeadForm,
      cards: nativeCards,
      selectedByTab: nativeSelectedByTab,
      requiredOverrides: nativeRequiredOverrides,
      constraintValues: nativeConstraintValues,
      placementAdByChannel,
    });
  }, [
    isOffsiteEdit,
    values.name,
    values.channels,
    createLeadForm,
    nativeCards,
    nativeSelectedByTab,
    nativeRequiredOverrides,
    nativeConstraintValues,
    placementAdByChannel,
  ]);

  const offsiteEditHasPendingChanges =
    isOffsiteEdit &&
    offsiteEditBaseline != null &&
    currentOffsiteEditSnapshot != null &&
    !offsiteEditSnapshotsEqual(currentOffsiteEditSnapshot, offsiteEditBaseline);

  const submitDisabled =
    !isValid ||
    (isOffsiteMode && !isNativeConfigValid) ||
    (!isOffsiteMode && !dirty) ||
    (isOffsiteMode && !isOffsiteEdit && !dirty) ||
    (isOffsiteEdit && (offsiteEditBaseline === null || !offsiteEditHasPendingChanges));
  const submitTooltip = (() => {
    if (!isOffsiteMode) return undefined;
    if (exceedsNativeCardLimit) {
      return `Maximum ${MAX_NATIVE_TEMPLATE_GENERAL_CARDS} cards allowed (including Featured). Lead Form is not counted.`;
    }
    if (emptyTabKeys.size > 0) return 'Add at least one variable to every tab';
    return undefined;
  })();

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
              disabled={submitDisabled}
              label={templateId ? 'Edit Template' : 'Create Template'}
              data-testid={templateId ? 'creative-save-button' : 'creative-submit-button'}
              title={submitTooltip}
            />
          </div>
        )}
      />
      <div className={styles.form_body}>
        {enableDestinationSelection && (
          <CampaignDestinationSection
            value={campaignDestination}
            onChange={setCampaignDestination}
            section="Template"
            label="Template"
            title="Template Details"
            showSubtitle={false}
            onChangeName={handleChange}
            values={values}
            errors={errors as Record<string, string>}
            touched={touched as Record<string, boolean>}
          />
        )}

        {(!!templateId || !enableDestinationSelection) ? (
          <div className={styles.template_configurations}>
            <FormHeaderSnippet
              icon={<BookUser size={20} />}
              title="Template details"
              subTitle="Identify this template in the library"
              borderBottom
              noPadding={false}
            />
            <div className={styles.row_wrapper}>
              <div className={styles.configurations}>
                <Field label="Template Name" required errorMessage={touched.name && errors.name}>
                  <CarterInput
                    name="name"
                    value={values.name}
                    placeholder="Enter name for this template"
                    onChange={handleChange}
                    data-testid="creative-name-input"
                    maxLength={255}
                  />
                </Field>
              </div>
            </div>
          </div>
        ) : null}

        <div className={styles.template_configurations}>
          <FormHeaderSnippet
            icon={<BookUser size={20} />}
            title="Channels & Placements"
            subTitle="Select channels, then pick which Native placements this template applies to"
            borderBottom
            noPadding={false}
          />
          {campaignDestination === PlatformScope.OffSite ? (
            <div>
              <div className={styles.row_wrapper}>
                <div className={styles.configurations}>
                  <OffsiteTemplateConfiguration
                    channels={values.channels ?? []}
                    createLeadForm={createLeadForm}
                    onChannelsChange={next => setFieldValue('channels', next)}
                    channelsError={
                      submitCount > 0 && errors.channels
                        ? typeof errors.channels === 'string'
                          ? errors.channels
                          : 'Please select at least one channel'
                        : undefined
                    }
                    placementAdByChannel={placementAdByChannel}
                    onPlacementAdByChannelChange={setPlacementAdByChannel}
                  />
                </div>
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
                      label="Create Template Variable"
                      size="small"
                      onClick={() => {
                        setDrawerMode('onsite');
                        setIsDrawerVisible(true);
                      }}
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
        {campaignDestination === PlatformScope.OffSite ? (
          <div className={styles.template_configurations}>
            <FormHeaderSnippet
              icon={<BookUser size={20} />}
              title="Template Configuration"
              subTitle="Set Variables for your Native Ad Template"
              borderBottom
              noPadding={false}
              ActionComponent={
                <div className={styles.configuration_header_actions}>
                  <CarterSwitch
                    id="template-create-lead-form"
                    label="Create Lead Form"
                    checked={createLeadForm}
                    size="small"
                    onChange={({ target }) => setCreateLeadForm(target.checked)}
                  />
                  <Button
                    variant="secondary"
                    size="small"
                    label="Add Native Variable"
                    icon={<PlusIcon />}
                    iconPosition="left"
                    type="button"
                    onClick={() => {
                      setDrawerMode('offsite-native');
                      setDrawerKey(k => k + 1);
                      setIsDrawerVisible(true);
                    }}
                  />
                </div>
              }
            />
            <div className={styles.native_template_configuration_body}>
              <NativeTemplateVariableConfiguration
                createLeadForm={createLeadForm}
                iabVariables={nativeIabCatalog}
                constraintDefinitions={constraintDefinitions ?? []}
                constraintValues={nativeConstraintValues}
                requiredOverrides={nativeRequiredOverrides}
                activeTab={nativeActiveTabKey}
                selectedByTab={nativeSelectedByTab}
                cards={nativeCards}
                emptyTabKeys={emptyTabKeys}
                templateAdMediaKind={templateAdMediaKind}
                hasTtdChannel={(values.channels ?? []).some(ch => ch.code === ChannelCode.TradeDesk)}
                onCardsChange={setNativeCards}
                onActiveTabChange={setNativeActiveTabKey}
                onSelectedByTabChange={setNativeSelectedByTab}
                onConstraintValuesChange={setNativeConstraintValues}
                onRequiredOverridesChange={setNativeRequiredOverrides}
              />
            </div>
          </div>
        ) : null}
      </div>
      <CarterDrawer
        open={isDrawerVisible}
        anchor="right"
        onClose={handleDrawerClose}
        drawerProps={{
          sx: {
            // Higher specificity than CarterDrawerRoot `& .MuiDrawer-paper`
            '&.MuiDrawer-root .MuiDrawer-paper': templateVariableDrawerPaperSx,
          },
        }}
        headerProps={{
          title: drawerMode === 'offsite-native' ? 'Add Native Variable' : 'Create Template Variable',
        }}
      >
        {drawerMode === 'offsite-native' ? (
          <OffsiteNativeVariableForm
            key={`${drawerKey}-${createLeadForm && nativeActiveTabKey === 'lead' ? 'lead' : 'general'}`}
            defaultVariableGroup={
              createLeadForm && nativeActiveTabKey === 'lead' ? IabVariableCategory.Lead : IabVariableCategory.General
            }
            onClose={handleDrawerClose}
            onCreateOffsiteVariable={handleCreateOffsiteVariable}
          />
        ) : (
          <OnsiteTemplateVariableForm onClose={handleDrawerClose} onAssetAdd={handleAssetAdd} />
        )}
      </CarterDrawer>
    </form>
  );
};

TemplateForm.getLayout = page => <InternalLayout head={{ title: 'Template Form' }}>{page}</InternalLayout>;

const templateVariableDrawerPaperSx = {
  zIndex: 1300,
  borderRadius: 2,
  mx: 2,
  mt: 2,
  mb: 2,
  width: '576px !important',
  maxWidth: '576px !important',
  height: 'calc(100vh - 32px)',
  maxHeight: 'calc(100vh - 32px)',
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
  boxSizing: 'border-box',
};

export default TemplateForm;
