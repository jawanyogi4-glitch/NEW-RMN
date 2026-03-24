import { Formik, FormikHelpers, FormikProps, setNestedObjectValues } from 'formik';
import { useMemo, useRef, useState } from 'react';
import { AdItemInput, StatusType } from 'types';
import useSWR from 'swr';
import { NextRouter, useRouter } from 'next/router';
import isEmpty from 'lodash/isEmpty';
import isEqual from 'lodash/isEqual';
import { CopyIcon } from '@/lib/icons';
import useUser from '@/contexts/user-data/user-data.hook';
import useAccount from '@/contexts/account/account-data.hook';
import AdItemService from '@/services/ad-item/ad-item.service';
import { adItemFormSchema } from '@/common/schemas/ad-item.schema.yup';
import { closeDialog, showAlert, showDialog } from '@/redux/actions';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import ROUTES from '@/common/routes';
import useCarterFormTracking from '@/contexts/form-tracking/carter-form-tracking.hook';
import {
  getAdItemApprovalRules,
  getAdItemDynamicApprovalWarningMessage,
  getAdItemInitialValues,
  getAdItemPayload,
  validateAdItemBudgetForm,
} from '../helper/ad-item-form.helper';
import { useCampaignDetails } from '../../contexts/campaign-details.provider';
import { useCampaignFormQueryHelper } from '../../helpers/campaign-progress.helper';
import { AdItemFormInput } from '../helper/ad-item-form-types';
import styles from '../styles/ad-item-form.module.scss';
import { AutoFillTargetingProvider } from './autofill-targeting.provider';
import { AdItemFormStatusProvider } from './ad-item-status.provider';

interface IAdItemFormProvider {
  onSubmit?: (values: AdItemInput, formikHelpers: FormikHelpers<AdItemFormInput>) => void;
  onReset?: (values: AdItemFormInput, formikHelpers: FormikHelpers<AdItemFormInput>) => void;
  children: (props: FormikProps<AdItemFormInput>) => React.ReactNode;
}

const isEditMode = (router: NextRouter, adItemId?: string): boolean => {
  const { pathname, query } = router;
  const activeStep = Number(query.step);
  if (pathname.includes(ROUTES.CAMPAIGN.ADD)) {
    return !!adItemId && activeStep === 1;
  }
  if (pathname.includes(ROUTES.AD_ITEM.EDIT)) {
    return true;
  }
  if (pathname.includes(ROUTES.AD_ITEM.ADD)) {
    return !!adItemId && activeStep === 0;
  }
  return false;
};

const AdItemFormProvider: React.FC<IAdItemFormProvider> = props => {
  const { children, onReset, onSubmit = () => {} } = props;
  const router = useRouter();
  const { enableKeywordBroadMatch } = useConfigs();
  const { adItemId } = useCampaignFormQueryHelper();
  const { isAdvertiser } = useUser();
  const { timeZone } = useAccount();
  const formRef = useRef<FormikProps<AdItemFormInput>>(null);
  const [initialValues, setInitialValues] = useState<AdItemFormInput>({ pageType: [], platformIds: [], priority: 3 });

  const adItemService = useMemo(() => new AdItemService(), []);
  const { campaign } = useCampaignDetails();

  const { data } = useSWR(
    { key: 'ad-item-details', id: adItemId, campaign, setInitialValues },
    payload => (payload.id && campaign?.updatedAt ? adItemService.getAdItemById({ id: payload.id }) : undefined),
    {
      onSuccess: async response => {
        const iValues = await getAdItemInitialValues(response?.data?.adItemById, { isAdvertiser, timeZone, campaign });
        setInitialValues(prev => ({ ...prev, ...iValues }));
      },
    },
  );
  useCarterFormTracking();

  const isViewMode = router.pathname.includes('view-ad-item') && !!adItemId;
  const isActive =
    Number(data?.data?.adItemById?.impressions) > 0 ||
    Number(data?.data?.adItemById?.clicks) > 0 ||
    Number(data?.data?.adItemById?.adSpent) > 0;

  const isActiveOrDraft =
    [StatusType.Active, StatusType.Draft, StatusType.Denied].includes(data?.data?.adItemById?.status as StatusType) ||
    !adItemId;

  const validateForm = async (values: AdItemFormInput, formikHelpers: FormikHelpers<AdItemFormInput>) => {
    const formErrors = validateAdItemBudgetForm(values, { prevData: data?.data?.adItemById });

    if (!isEmpty(formErrors)) {
      if (formRef.current) {
        formRef.current.setErrors({ ...formRef.current.errors, ...formErrors });
        formRef.current.setTouched({ ...formRef.current.touched, ...setNestedObjectValues(formErrors, true) }, false);
      }
      showAlert({
        title:
          'One or more sections contain incomplete or invalid information. Please review and correct the relevant details to proceed.',
        variant: 'danger',
      });
      return;
    }
    const payload = getAdItemPayload(values, campaign, { enableKeywordBroadMatch, timeZone });
    const initialValue = getAdItemPayload(initialValues, campaign, {
      enableKeywordBroadMatch,
      timeZone,
    });
    const isEqualValues = isEqual(payload, initialValue);
    const helpers = { ...formikHelpers, isEqualValues };
    if (isEqualValues) {
      onSubmit(payload, helpers);
    } else {
      const { isActiveUnderReviewAllowed, isDraftAllowed, isPopUpNeeded } = await getAdItemApprovalRules(
        {
          id: adItemId,
          adItemInput: payload,
        },
        { isEditMode: isEditMode(router, adItemId) },
      );

      if (isPopUpNeeded) {
        const Message = getAdItemDynamicApprovalWarningMessage();
        showDialog({
          title: 'Confirm Submission',
          description: Message,
          icon: CopyIcon,
          onClose: () => closeDialog(),
          confirmButtonProps: {
            onClick: () => onSubmit({ ...payload, underReview: true }, helpers),
            disabled: !isActiveUnderReviewAllowed,
            className: styles.submit_for_approval_btn,
            label: 'Submit For Approval',
          },
          rejectButtonProps: {
            onClick: () => onSubmit({ ...payload, underReview: false }, helpers),
            label: 'Save as Draft',
            disabled: !isDraftAllowed,
            variant: 'tertiary',
          },
        });
      } else {
        onSubmit(payload, helpers);
      }
    }
  };

  return (
    <AdItemFormStatusProvider
      value={{
        prevData: data?.data?.adItemById,
        isEditMode: isEditMode(router, adItemId),
        isViewMode,
        isActive,
        isActiveOrDraft,
      }}
    >
      <AutoFillTargetingProvider>
        <Formik
          initialValues={initialValues}
          innerRef={formRef}
          validationSchema={adItemFormSchema}
          enableReinitialize
          onReset={onReset}
          onSubmit={validateForm}
        >
          {children}
        </Formik>
      </AutoFillTargetingProvider>
    </AdItemFormStatusProvider>
  );
};

export default AdItemFormProvider;
