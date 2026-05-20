import React, { PropsWithChildren, RefObject } from 'react';
import { carterColors, StepperBreadcrumb, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import { Form } from 'formik';
import { ChevronLeftIcon } from '@/lib/icons';
import { LabelToolTip } from '@/components/tooltip';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { AdItemFormInput } from '@/modules/campaign-forms/ad-item/helper/ad-item-form-types';
import styles from './form-layout.module.scss';
import ProgressPanel, { IProgressPanel } from './components/progress-panel/progress-panel.component';
import AdItemEstimatesPanel from './components/ad-item-estimates/ad-item-estimates-panel.component';
import { useFormLayoutStickyOffsets } from './hooks/use-form-layout-sticky-offsets.hook';

interface IFormLayout {
  stepsConfig?: {
    steps: string[];
    activeStep: number;
    onStepClick?: (stepIndex: number) => void;
    enabledSteps?: number[];
  };
  adItemEstimateData?: AdItemFormInput;
  backTitle?: string;
  pageTitle?: string;
  progressConfigs?: IProgressPanel;
  onBackClick?: () => void;
  ActionComponent?: () => JSX.Element;
  layoutRef?: RefObject<HTMLFormElement>;
  backButtonTestId?: string;
}

export const FormLayout: React.FC<PropsWithChildren<IFormLayout>> = props => {
  const router = useRouter();
  const {
    layoutRef,
    children,
    adItemEstimateData,
    onBackClick = router.back,
    backTitle,
    pageTitle,
    stepsConfig,
    progressConfigs,
    ActionComponent,
    backButtonTestId,
  } = props;

  const { enableAdItemEstimates } = useFeatureFlag();
  const estimatesVisible = Boolean(enableAdItemEstimates && adItemEstimateData);
  const { headerRef, estimatesPanelRef, estimatesStickyTop, progressStickyTop } = useFormLayoutStickyOffsets({
    estimatesVisible,
  });

  return (
    <Form
      ref={layoutRef}
      className={styles.container}
      onKeyDown={e => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
          // To Restrict the form submission whenever user clicks enter on any field
          e.preventDefault();
        }
      }}
    >
      <div ref={headerRef} className={styles.header_container}>
        <div className={styles.title_container}>
          <button className={styles.back_actions} type="button" onClick={onBackClick} data-testid={backButtonTestId}>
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
        {Number(stepsConfig?.steps.length) > 0 && (
          <div className={styles.steps_container}>
            <StepperBreadcrumb
              steps={stepsConfig?.steps}
              activeStep={stepsConfig?.activeStep}
              clickable={!!stepsConfig?.onStepClick}
              onStepClick={stepsConfig?.onStepClick}
              enabledSteps={stepsConfig?.enabledSteps || []}
            />
          </div>
        )}
      </div>
      <div className={styles.body_container}>
        <div className={styles.panel_container}>
          {enableAdItemEstimates && adItemEstimateData && (
            <AdItemEstimatesPanel
              ref={estimatesPanelRef}
              adItemEstimateData={adItemEstimateData}
              stickyTop={estimatesStickyTop}
            />
          )}
          {progressConfigs?.title && (
            <ProgressPanel {...progressConfigs} stickyTop={progressStickyTop} />
          )}
        </div>
        {children}
      </div>
    </Form>
  );
};
