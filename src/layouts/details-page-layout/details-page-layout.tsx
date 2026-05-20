import React, { useRef, useState } from 'react';
import { Skeleton, IconButton } from '@mui/material';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { CarterCarousel, CarterTabType, CarterTabs, Typography, carterColors } from 'shyftlabs-dsl';
import FieldItem from '@/components/field-item/field-item.component';
import WarningBar, { IWarningBar } from '@/components/warning-bar/warning-bar.component';
import { convertToTitleCase, numericHelper } from '@/common/helpers';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import styles from './styles/details-page-layout.module.scss';

interface IBudgetItem {
  id: string | number;
  title?: string;
  adSpent?: number;
  totalBudget?: number;
  logoUrl?: string;
}
interface IDetailsLayout {
  isLoadingDetails?: boolean;
  budget: Partial<Record<'adSpent' | 'totalBudget', number>>;
  fieldsData: Array<{ key: string; label: string; value: React.ReactNode }>;
  tabs: Array<CarterTabType>;
  currentTab: string;
  handleTabChange: (tab: string) => void;
  budgetTitle?: string;
  warnings?: Array<IWarningBar>;
  onCloseWarning?: (index: number) => void;
  channelBudgets?: IBudgetItem[];
  campaignAdItemStartDate?: string;
}

const DetailsPageLayout = (props: IDetailsLayout) => {
  const {
    isLoadingDetails,
    budget,
    channelBudgets,
    fieldsData,
    tabs,
    currentTab,
    handleTabChange,
    warnings,
    onCloseWarning,
    campaignAdItemStartDate,
  } = props;

  const carouselRef = useRef<any>(null);
  const [navState, setNavState] = useState<any>({
    canGoPrev: false,
    canGoNext: true,
    isTransitioning: false,
  });

  const daysSinceStart = campaignAdItemStartDate
    ? Math.max(0, Math.floor((Date.now() - new Date(campaignAdItemStartDate).getTime()) / (1000 * 60 * 60 * 24)))
    : 0;

  const cardContent = (budget: IBudgetItem) => {
    const barWidth = budget.totalBudget ? Math.min(((budget.adSpent || 0) / budget.totalBudget) * 100, 100) : 0;
    return (
      <div className={styles.channel_budget_card}>
        <div className={styles.channel_budget_heading}>
          <Typography variant="caption-bold" color={carterColors['brand-500']}>
            {budget.title ? convertToTitleCase(budget.title) : 'Campaign Budget'}
          </Typography>
        </div>
        <div className={styles.budget_spend_section}>
          <div className={styles.budget_section}>
            <Typography variant="caption-regular" color={carterColors['text-500']}>
              Budget:
            </Typography>
            <Typography variant="caption-bold" color={carterColors['text-800']}>
              <NumericHelper value={budget.totalBudget || 0} config={{ trimTo: 2 }} showTooltip mode="currency" />
            </Typography>
          </div>
          <div className={styles.spend_section}>
            <Typography variant="caption-regular" color={carterColors['text-800']}>
              Spend:
            </Typography>
            <Typography variant="caption-regular" color={carterColors['text-800']}>
              <NumericHelper value={budget.adSpent || 0} config={{ trimTo: 2 }} showTooltip mode="currency" />
            </Typography>
          </div>
        </div>
        <div className={styles.bar_wrapper}>
          <div className={styles.bar_container} style={{ width: budget.totalBudget ? `${barWidth}%` : 0 }} />
        </div>
        <div className={styles.bar_text_wrapper}>
          <Typography variant="caption-bold" color={carterColors['green-500']}>
            {Math.round(barWidth)}%
          </Typography>
          <div className={styles.bar_text_dot} />
          <Typography variant="caption-bold" color={carterColors['green-500']}>
            On Track
          </Typography>
        </div>
      </div>
    );
  };

  return (
    <div className={styles.content_wrapper}>
      {Number(warnings?.length) > 0 && (
        <div className={styles.warnings_container}>
          {warnings?.map((item, index) => (
            <WarningBar
              {...item}
              key={item.label as string}
              onCloseClick={() => onCloseWarning && onCloseWarning(index)}
            />
          ))}
        </div>
      )}
      <div className={styles.details_card}>
        <div className={styles.body_container}>
          {isLoadingDetails ? (
            <div className={styles.horizontal_row}>
              <Skeleton width="100%" height={100} variant="rectangular" />
              <Skeleton width="35%" height={100} variant="rectangular" />
            </div>
          ) : (
            <div className={styles.horizontal_row}>
              <div className={styles.info_wrapper}>
                {fieldsData.map(({ key, label, value }) => (
                  <FieldItem key={key} label={label} value={value} />
                ))}
              </div>
              <div className={styles.budget_wrapper}>
                <div className={styles.campaign_budget_wrapper}>
                  <Typography variant="caption-semibold" color={carterColors['text-900']}>
                    Campaign Budget
                  </Typography>
                  <Typography variant="h2-bold" color={carterColors['text-900']}>
                    {numericHelper(budget.totalBudget || 0, { append: '$' })}
                  </Typography>
                  <div className={styles.campaign_stat_wrapper}>
                    <div className={styles.campaign_spend_left_wrapper}>
                      <div className={styles.campaign_spend_wrapper}>
                        <Typography variant="body-regular" color={carterColors['text-700']}>
                          Spend:
                        </Typography>
                        <Typography variant="body-bold" color={carterColors['text-800']}>
                          <NumericHelper
                            value={budget.adSpent || 0}
                            config={{ trimTo: 2 }}
                            showTooltip
                            mode="currency"
                          />
                        </Typography>
                      </div>
                      <div className={styles.campaign_spend_wrapper}>
                        <Typography variant="body-regular" color={carterColors['text-700']}>
                          Left:
                        </Typography>
                        <Typography variant="body-bold" color={carterColors['orange-700']}>
                          <NumericHelper
                            value={(budget.totalBudget || 0) - (budget.adSpent || 0)}
                            config={{ trimTo: 2 }}
                            showTooltip
                            mode="currency"
                          />
                        </Typography>
                      </div>
                    </div>
                    <div className={styles.bar_wrapper}>
                      <div
                        className={styles.bar_container}
                        style={{
                          background: carterColors['brand-400'],
                          width: budget.totalBudget
                            ? `${
                                budget.totalBudget
                                  ? Math.min(((budget.adSpent || 0) / budget.totalBudget) * 100, 100)
                                  : 0
                              }%`
                            : 0,
                        }}
                      />
                    </div>
                    <Typography variant="caption-regular" color={carterColors['text-500']}>
                      Indicator on the bar shows expected spend at day {daysSinceStart}
                    </Typography>
                  </div>
                </div>
                <div className={styles.channel_budget_wrapper}>
                  <div className={styles.channel_budget_heading}>
                    <Typography variant="caption-semibold" color={carterColors['text-900']}>
                      Budget Pacing by Channel
                    </Typography>
                    {channelBudgets && channelBudgets.length > 0 && (
                      <div className={styles.carousel_nav_buttons}>
                        <IconButton
                          size="small"
                          disabled={!navState.canGoPrev || navState.isTransitioning}
                          onClick={() => carouselRef.current?.goToPrevious()}
                          aria-label="Previous channel"
                        >
                          <ArrowLeft size={16} />
                        </IconButton>
                        <IconButton
                          size="small"
                          disabled={!navState.canGoNext || navState.isTransitioning}
                          onClick={() => carouselRef.current?.goToNext()}
                          aria-label="Next channel"
                        >
                          <ArrowRight size={16} />
                        </IconButton>
                      </div>
                    )}
                  </div>
                  <div className={styles.channel_card_wrapper}>
                    {channelBudgets && channelBudgets.length > 0 ? (
                      <CarterCarousel
                        ref={carouselRef}
                        items={channelBudgets}
                        height="120px"
                        showIndicators={false}
                        showNavigation={false}
                        showCounter={false}
                        renderItem={item => cardContent(item)}
                        getItemId={item => item.id}
                        visibleItemsCount={6}
                        onNavigationStateChange={setNavState}
                      />
                    ) : (
                      <div className={styles.no_data}>
                        <Typography>No Data Found</Typography>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className={styles.tab_section}>
        <CarterTabs tabs={tabs} noPadding variant="pill" onChange={handleTabChange} activeTab={currentTab} />
      </div>
    </div>
  );
};

export default DetailsPageLayout;
