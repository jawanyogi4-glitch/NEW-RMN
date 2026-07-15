import React, { RefObject, useContext, useMemo, useRef, useState } from 'react';
import { Formik, FormikHelpers, FormikProps, yupToFormErrors } from 'formik';
import { Creative, CreativeInput, PageCategory, Maybe, Product, TargetingSourceType, KeywordInput } from 'types';
import * as yup from 'yup';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { CopyIcon } from '@/lib/icons';
import CreativeService from '@/services/creative/creative.service';
import logger from '@/common/logger';
import { creativeSchema } from '@/common/schemas/creative-schema.yup';
import useAccount from '@/contexts/account/account-data.hook';
import { closeDialog, showAlert, showDialog } from '@/redux/actions';
import useUser from '@/contexts/user-data/user-data.hook';
import useCarterFormTracking from '@/contexts/form-tracking/carter-form-tracking.hook';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import { AgentContextType } from '@/contexts/chat-agent/chat-agent.helper';
import {
  constructCreativePayload,
  CREATIVE_FORM_INITIAL_VALUES,
  getCreativeApprovalRules,
  getCreativeDynamicApprovalWarningMessage,
  getCreativeInitialValues,
} from '../helper/creative-form.helper';
import { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import styles from '../styles/creative-form.module.scss';

export type CreativeFormInput = Omit<
  CreativeInput,
  | 'productIdList'
  | 'pageCategories'
  | 'pageCategoriesExact'
  | 'pageCategoriesInput'
  | 'pageCategoriesExactInput'
  | 'keywordsInput'
  | 'excludedKeywordsInput'
  | 'keywords'
  | 'excludedKeywords'
> & {
  productIdList?: Array<Product>;
  keywordsInput: Array<KeywordInput>;
  excludedKeywordsInput: Array<KeywordInput>;
  pageCategoriesInput: Array<{ category: PageCategory; targetingSourceType: TargetingSourceType }>;
  pageCategoriesExactInput: Array<{ category: PageCategory; targetingSourceType: TargetingSourceType }>;
};

interface ICreativeFormProvider {
  onSubmit?: (values: CreativeInput, formikHelpers: FormikHelpers<CreativeFormInput>) => void;
  onReset?: (values: CreativeFormInput, formikHelpers: FormikHelpers<CreativeFormInput>) => void;
  children: (props: FormikProps<CreativeFormInput>) => React.ReactNode;
}

type TCreativeFormContext = {
  creative?: Maybe<Creative>;
  creativeId?: string;
  isViewMode?: boolean;
  isEditMode?: boolean;
  layoutRef?: RefObject<HTMLFormElement>;
};

const CreativeFormContext = React.createContext<TCreativeFormContext>({});

export const useCreativeFormContext = () => useContext(CreativeFormContext);

export const CreativeFormProvider: React.FC<ICreativeFormProvider> = props => {
  const { children, onSubmit = () => {}, onReset } = props;
  const router = useRouter();
  const { isAdvertiser } = useUser();
  const { timeZone } = useAccount();
  const { setChatContext } = useChatAgent();
  const creativeService = useMemo(() => new CreativeService(), []);
  const { adItem } = useAdItemDetails();
  const [initialValues, setInitialValues] = useState<CreativeFormInput>(CREATIVE_FORM_INITIAL_VALUES);
  const formRef = useRef<FormikProps<CreativeFormInput>>(null);

  const isViewMode = router.pathname.includes('view-creative') && !!router.query.creativeId;
  const isEditMode = router.pathname.includes('edit-creative') && !!router.query.creativeId;
  const creativeId = router.query.creativeId as string;
  const layoutRef = useRef<HTMLFormElement>(null);

  useCarterFormTracking();
  const { data } = useSWR(
    {
      key: 'creative-details-for-creative-form',
      id: router.query.creativeId as string,
      adItem,
      adItemId: adItem?.id,
      setInitialValues,
      isAdvertiser,
      timeZone,
    },
    payload => (payload.id && payload.adItemId ? creativeService.getCreativeById({ id: payload.id }) : undefined),
    {
      onSuccess: async response => {
        const creativeInput = await getCreativeInitialValues({
          adItem,
          creative: response?.data?.creativeById,
          timeZone,
          isAdvertiser,
        });
        setInitialValues(
          prev =>
            ({
              ...prev,
              ...creativeInput,
            } as any),
        );
        setChatContext({
          id: response?.data?.creativeById?.id ?? '',
          name: response?.data?.creativeById?.name ?? '',
          type: AgentContextType.CREATIVE,
        });
      },
    },
  );

  const handleCreativeSubmit = async (values: CreativeFormInput, formikHelpers: FormikHelpers<CreativeFormInput>) => {
    let payload: CreativeInput;
    // Stage 1: validation + payload construction. These surface their own field/alert errors,
    // so we only translate validation errors to the form and never fall through to submit.
    try {
      const creativeValues: any = await creativeSchema.validate(values);
      payload = await constructCreativePayload(creativeValues, adItem, timeZone);
    } catch (err) {
      if (err instanceof yup.ValidationError) {
        const res = yupToFormErrors(err);
        if (formRef.current) {
          formRef.current.setErrors(res);
        }
      } else {
        // constructCreativePayload surfaces its own alert (e.g. media upload) - just log here.
        logger.error(err);
      }
      return;
    }

    // Stage 2: approval rules gate + submit. If getCreativeApprovalRules throws (e.g. backend
    // InvalidInputException when there are no changes), we must NOT proceed to onSubmit/updateCreative.
    try {
      const { isActiveUnderReviewAllowed, isDraftAllowed, isPopUpNeeded } = await getCreativeApprovalRules(
        { id: creativeId, creativeInput: payload },
        { isEditMode },
      );
      if (isPopUpNeeded) {
        const Message = getCreativeDynamicApprovalWarningMessage();
        showDialog({
          title: 'Confirm Submission',
          description: Message,
          icon: CopyIcon,
          onClose: () => closeDialog(),
          confirmButtonProps: {
            onClick: () => onSubmit({ ...payload, underReview: true }, formikHelpers),
            disabled: !isActiveUnderReviewAllowed,
            className: styles.submit_for_approval_btn,
            label: 'Submit For Approval',
          },
          rejectButtonProps: {
            onClick: () => onSubmit({ ...payload, underReview: false }, formikHelpers),
            label: 'Save as Draft',
            disabled: !isDraftAllowed,
            variant: 'tertiary',
          },
        });
        return;
      }

      onSubmit(payload, formikHelpers);
    } catch (err) {
      // Approval-rules check failed - block the update. GraphQL errors are already surfaced
      // globally by the Apollo error link, so only alert here for other failures (network,
      // empty response) to avoid showing the same message twice.
      if (!(err as any)?.graphQLErrors?.length) {
        showAlert({
          title: (err as any)?.message || 'Unable to submit creative. Please try again.',
          variant: 'danger',
        });
      }
    }
  };

  return (
    <CreativeFormContext.Provider
      value={{ isViewMode, isEditMode, creativeId, layoutRef, creative: data?.data?.creativeById }}
    >
      <Formik
        innerRef={formRef}
        initialValues={initialValues}
        validationSchema={creativeSchema}
        enableReinitialize
        onReset={onReset}
        onSubmit={handleCreativeSubmit}
      >
        {children}
      </Formik>
    </CreativeFormContext.Provider>
  );
};
