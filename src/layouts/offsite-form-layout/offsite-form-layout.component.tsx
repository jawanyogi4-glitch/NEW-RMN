import React, { PropsWithChildren } from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { ChevronLeftIcon } from 'lucide-react';
import { useRouter } from 'next/router';
import { Form } from 'formik';
import { LabelToolTip } from '@/components/tooltip';
import styles from './styles/offsite-form-layout.module.scss';
import { OffsiteStepsConfig } from './helpers/offsite-steps-config';
import { StepConfig, Stepper } from './components/stepper.component';

interface IOffsiteFormLayout {
  offsiteStepsConfig?: OffsiteStepsConfig;
  backTitle?: string;
  pageTitle?: string;
  onBackClick?: () => void;
  ActionComponent?: React.ComponentType;
  handleSubStepClick?: (subStepId: string) => void;
  getSectionErrors?: (section: string) => string[];
}

export const OffsiteFormLayout: React.FC<PropsWithChildren<IOffsiteFormLayout>> = props => {
  const router = useRouter();
  const {
    children,
    onBackClick = router.back,
    backTitle,
    pageTitle,
    offsiteStepsConfig,
    ActionComponent,
    handleSubStepClick,
    getSectionErrors,
  } = props;

  const getCurrentActiveStep = () => {
    const steps = [
      { path: '/campaign', step: 0 },
      { path: '/ad-item', step: 1 },
      { path: '/creative', step: 2 },
    ];

    const matchedStep = steps.find(({ path }) => router.pathname.includes(path));
    return matchedStep ? matchedStep.step : 2;
  };

  const currentActiveStep = getCurrentActiveStep();

  const transformStepsConfig = (config?: OffsiteStepsConfig): StepConfig[] => {
    if (!config) return [];

    return config?.steps?.map(step => ({
      id: step.key,
      title: step.title,
      subSteps: step.subSteps?.map(subStep => ({
        id: subStep.key,
        title: subStep.title,
        validated: subStep.validated,
        disabled: subStep.disabled,
        validationErrors: getSectionErrors ? getSectionErrors(subStep.key) : [],
      })),
    }));
  };

  const getCurrentStepInfo = (config?: OffsiteStepsConfig) => {
    if (!config || !config?.steps[config?.activeStep]) {
      return {
        currentStepId: '',
        completedStepIds: [],
        currentSubStepId: undefined,
        completedSubStepIds: [],
        validatedSubStepIds: [],
        disabledSubStepIds: [],
      };
    }

    const currentStep = config.steps[currentActiveStep];
    // Mark steps as completed if all their substeps are validated
    const completedSteps = config.steps
      .filter(step =>
        step.subSteps && step.subSteps.length > 0 ? step.subSteps.every(subStep => subStep.validated === true) : false,
      )
      .map(step => step.key);

    // If current step has sub-steps, determine current, completed, and validated sub-steps
    let currentSubStepId: string | undefined;
    let completedSubStepIds: string[] = [];
    let validatedSubStepIds: string[] = [];

    if (currentStep.subSteps && currentStep.subSteps.length > 0) {
      // Use activeSubStep if available, otherwise default to first sub-step
      const activeSubStepIndex = currentStep.activeSubStep ?? 0;
      currentSubStepId = currentStep.subSteps[activeSubStepIndex]?.key;
      completedSubStepIds = currentStep.subSteps.slice(0, activeSubStepIndex).map(subStep => subStep.key);
      // Collect validated sub-step IDs
      validatedSubStepIds = currentStep.subSteps
        .filter(subStep => subStep.validated === true)
        .map(subStep => subStep.key);
    }

    const getValidatedSubStepKeys = (data: any) => {
      return data
        .flatMap((item: any) => item.subSteps)
        .filter((subStep: any) => subStep.validated)
        .map((subStep: any) => subStep.key);
    };

    const getDisabledSubStepKeys = (data: any) => {
      return data
        .flatMap((item: any) => item.subSteps || [])
        .filter((subStep: any) => subStep.disabled)
        .map((subStep: any) => subStep.key);
    };

    return {
      currentStepId: currentStep.key,
      completedStepIds: completedSteps,
      currentSubStepId,
      completedSubStepIds,
      validatedSubStepIds: [...getValidatedSubStepKeys(config.steps), ...validatedSubStepIds],
      disabledSubStepIds: getDisabledSubStepKeys(config.steps),
    };
  };

  const steps = transformStepsConfig(offsiteStepsConfig);
  const stepInfo = getCurrentStepInfo(offsiteStepsConfig);

  return (
    <Form className={styles.container}>
      <div className={styles.header_container}>
        <div className={styles.title_container}>
          <button className={styles.back_actions} type="button" onClick={onBackClick}>
            <div className={styles.back_button}>
              <ChevronLeftIcon size={20} />
            </div>
            <Typography fontWeight="Medium" color={carterColors['brand-600']} trimLength={20}>
              {backTitle}
            </Typography>
          </button>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            <LabelToolTip
              buttonProps={{
                style: { color: carterColors['links-blue'] },
              }}
              label={pageTitle || 'Untitled'}
            />
          </Typography>
          <div className={styles.actions_container}>{ActionComponent ? <ActionComponent /> : null}</div>
        </div>
      </div>
      <div className={styles.body_container}>
        <Stepper
          steps={steps}
          currentStepId={stepInfo.currentStepId}
          completedStepIds={stepInfo.completedStepIds}
          currentSubStepId={stepInfo.currentSubStepId}
          completedSubStepIds={stepInfo.completedSubStepIds}
          validatedSubStepIds={stepInfo.validatedSubStepIds}
          disabledSubStepIds={stepInfo.disabledSubStepIds}
          handleSubStepClick={handleSubStepClick}
        />
        {children}
      </div>
    </Form>
  );
};
