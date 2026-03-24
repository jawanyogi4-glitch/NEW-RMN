import { useRef, useState, useEffect } from 'react';
import { setNestedObjectValues, useFormikContext } from 'formik';
import { AdItemType } from 'types';
import isEmpty from 'lodash/isEmpty';
import { CarterAccordion, carterColors, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import WarningBar from '@/components/warning-bar/warning-bar.component';
import ROUTES from '@/common/routes';
import { REQUIRED_BUDGET_LABELS, REQUIRED_AD_ITEM_LABELS, REQUIRED_TARGETING_LABELS } from '@/common/constants';
import logger from '@/common/logger';
import styles from '../styles/ad-item-form.module.scss';
import { AdItemFormInput, AdItemSectionType } from '../helper/ad-item-form-types';
import { useAdItemFormStatus } from '../context/ad-item-status.provider';
import { validateAdItemBudgetForm } from '../helper/ad-item-form.helper';
import ConfigurationForm from './sections/configuration-form.component';
import BudgetForm from './sections/budget-form.component';
import AudienceTargetingForm from './sections/audience-targeting-form.component';

const AdItemForm = () => {
  const router = useRouter();
  const [isWarningVisible, setIsWarningVisible] = useState<boolean>(true);
  const { isEditMode, layoutRef, prevData } = useAdItemFormStatus();
  const { values, errors, touched, setErrors, setTouched, validateForm, submitCount } =
    useFormikContext<AdItemFormInput>();
  const configurationRef = useRef<HTMLDivElement>(null);
  const budgetRef = useRef<HTMLDivElement>(null);
  const targetingRef = useRef<HTMLDivElement>(null);

  const [openAccordions, setOpenAccordions] = useState<Record<AdItemSectionType, boolean>>(() => {
    const section = router.query.section as string;

    switch (section) {
      case 'budget':
        return {
          config: false,
          budget: true,
          targeting: false,
        };
      case 'targeting':
        return {
          config: false,
          budget: false,
          targeting: true,
        };
      default:
        return {
          config: true,
          budget: false,
          targeting: false,
        };
    }
  });

  const expandAccordion = (type: AdItemSectionType) => {
    const element =
      type === 'config' ? configurationRef.current : type === 'budget' ? budgetRef.current : targetingRef.current;
    setTimeout(() => {
      scrollToSection(element);
    }, 750);
  };

  const scrollToSection = (element: HTMLElement | null) => {
    const isMultiStepJourney = !router.pathname.includes(ROUTES.AD_ITEM.EDIT);
    const stickyHeaderHeight = isMultiStepJourney ? 120 : 80;
    if (layoutRef?.current && element) {
      layoutRef.current.scrollTo({
        top: element.offsetTop - stickyHeaderHeight,
        behavior: 'smooth',
      });
    }
  };

  useEffect(() => {
    let timeoutId: NodeJS.Timeout;

    const checkErrorsAndExpand = async () => {
      try {
        const formErrors = validateAdItemBudgetForm(values, { prevData });
        const validationErrors = await validateForm();
        const combinedErrors = { ...(formErrors ?? {}), ...(validationErrors ?? {}) };
        if (!isEmpty(combinedErrors)) {
          setErrors({ ...(errors ?? {}), ...combinedErrors });
          setTouched({ ...(touched ?? {}), ...setNestedObjectValues(combinedErrors, true) }, false);
        }
        const configErrors = Object.keys(combinedErrors).filter(field =>
          Object.keys(REQUIRED_AD_ITEM_LABELS).includes(field),
        );
        const budgetErrors = Object.keys(combinedErrors).filter(field =>
          Object.keys(REQUIRED_BUDGET_LABELS).includes(field),
        );
        const targetingErrors = Object.keys(combinedErrors).filter(field =>
          Object.keys(REQUIRED_TARGETING_LABELS).includes(field),
        );

        const updated: Partial<Record<AdItemSectionType, boolean>> = {};

        if (configErrors.length > 0) updated.config = true;
        if (budgetErrors.length > 0) updated.budget = true;
        if (targetingErrors.length > 0) updated.targeting = true;

        if (Object.keys(updated).length > 0) {
          setOpenAccordions(prev => ({
            ...prev,
            ...updated,
          }));
          timeoutId = setTimeout(() => {
            let finalSectionToScroll = null;
            if (updated.config) {
              finalSectionToScroll = configurationRef.current;
            } else if (updated.budget) {
              finalSectionToScroll = budgetRef.current;
            } else if (updated.targeting) {
              finalSectionToScroll = targetingRef.current;
            }

            if (finalSectionToScroll) {
              scrollToSection(finalSectionToScroll);
            }
          }, 750);
        }
      } catch (error) {
        logger.error('Form validation failed:', error);
      }
    };

    if (submitCount > 0) {
      checkErrorsAndExpand();
    }

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
    };
  }, [submitCount]);

  const handleAccordionClick = (type: AdItemSectionType, opened: boolean) => {
    setOpenAccordions(prev => ({
      ...prev,
      [type]: opened,
    }));

    if (opened) {
      expandAccordion(type);
    }
  };

  const handleNextClick = (newState: Partial<Record<AdItemSectionType, boolean>>, nextOpen?: AdItemSectionType) => {
    setOpenAccordions(prev => ({
      ...prev,
      ...newState,
    }));

    if (nextOpen) {
      expandAccordion(nextOpen);
    }
  };

  const getAccordionBaseProps = ({
    section,
    title,
    testId,
  }: {
    section: AdItemSectionType;
    title: string;
    testId?: string;
  }): any => {
    return {
      title: (
        <Typography horizontalPadding="16px" variant="body-large-semibold" color={carterColors['text-900']}>
          {title}
        </Typography>
      ),
      variant: 'secondary',
      backgroundColor: openAccordions[section] ? carterColors['brand-100'] : carterColors.white,
      hoverColor: openAccordions[section] ? carterColors['brand-100'] : carterColors.white,
      expanded: openAccordions[section],
      headerHeight: 56,
      contentPadding: 0,
      onClick: (isOpen: boolean) => handleAccordionClick(section, isOpen),
      themeProps: { container: { style: { border: 'none' } } },
      testId: testId,
    };
  };

  return (
    <div className={styles.container}>
      {isEditMode && isWarningVisible && values.type === AdItemType.Display && (
        <WarningBar
          label="Any Changes made to this ad item could cause the linked creatives to become inactive."
          onCloseClick={() => setIsWarningVisible(false)}
        />
      )}
      <div ref={configurationRef} data-testid="config-section-container">
        <CarterAccordion
          {...getAccordionBaseProps({
            section: 'config',
            title: 'Ad Item Specifications',
            testId: 'ad-item-config-section',
          })}
        >
          <ConfigurationForm onNext={handleNextClick} />
        </CarterAccordion>
      </div>
      <div ref={budgetRef} data-testid="budget-section-container">
        <CarterAccordion
          {...getAccordionBaseProps({
            section: 'budget',
            title: 'Budget',
            testId: 'ad-item-budget-section',
          })}
        >
          <BudgetForm expanded={openAccordions.budget} onNext={handleNextClick} />
        </CarterAccordion>
      </div>
      <div ref={targetingRef} data-testid="targeting-section-container">
        <CarterAccordion
          {...getAccordionBaseProps({
            section: 'targeting',
            title: 'Audience Targeting',
            testId: 'aditem-audience-targeting-section',
          })}
        >
          <AudienceTargetingForm expanded={openAccordions.targeting} onNext={handleNextClick} />
        </CarterAccordion>
      </div>
    </div>
  );
};

export default AdItemForm;
