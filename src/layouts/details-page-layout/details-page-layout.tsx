import React from 'react';
import { Skeleton } from '@mui/material';
import { CarterTabType, CarterTabs, Tooltip, Typography, carterColors } from 'shyftlabs-dsl';
import Image from 'next/image';
import { DspChannel, AdAccount } from 'types';
import { InfoIcon, Layers2Icon } from 'lucide-react';
import FieldItem from '@/components/field-item/field-item.component';
import WarningBar, { IWarningBar } from '@/components/warning-bar/warning-bar.component';
import SocialBudgetCard from '@/modules/social-ad-item-details/components/social-budget-card/social-budget-card.component';
import styles from './styles/details-page-layout.module.scss';

type ChannelType = DspChannel | AdAccount;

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
  channels?: ChannelType[];
  onFilterSelection?: (channelCode?: string) => void;
  selectedChannelCode?: string;
}

const DetailsPageLayout = (props: IDetailsLayout) => {
  const {
    isLoadingDetails,
    budget,
    fieldsData,
    tabs,
    currentTab,
    handleTabChange,
    budgetTitle,
    warnings,
    onCloseWarning,
    channels,
    onFilterSelection,
    selectedChannelCode,
  } = props;

  const getChannelCode = (channel: ChannelType): string | undefined => {
    if ('code' in channel) {
      return channel.code;
    }
    if ('dspCode' in channel) {
      return channel.dspCode ?? undefined;
    }
    return undefined;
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
              <div className={styles.left_section}>
                <div className={styles.info_section}>
                  {fieldsData.map(({ key, label, value }) => (
                    <FieldItem key={key} label={label} value={value} />
                  ))}
                </div>
                <div className={styles.filter_row}>
                  <div className={styles.filter_section}>
                    <Typography variant="body-regular" color={carterColors['text-800']}>
                      Filter Page by Channel{' '}
                    </Typography>
                    <Tooltip title="Select a channel to switch between unified campaign details to channel specific details">
                      <InfoIcon size={16} />
                    </Tooltip>
                  </div>

                  <div className={styles.icons_stack}>
                    {channels && channels?.length > 0
                      ? channels?.map((data, index) => {
                          const channelCode = getChannelCode(data);
                          const isActive = !selectedChannelCode || selectedChannelCode === channelCode;
                          return (
                            <div
                              key={index}
                              onClick={() => onFilterSelection && onFilterSelection(channelCode)}
                              className={styles.channel_logo_wrapper}
                              data-active={isActive}
                            >
                              <Image
                                alt="brand_logos"
                                src={data?.logoUrl ?? ''}
                                objectFit="contain"
                                width={24}
                                height={24}
                                className={styles.circular_halo}
                                data-active={isActive}
                              />
                              <div className={styles.indicator_dot} data-active={isActive} />
                            </div>
                          );
                        })
                      : '--'}
                    <div
                      className={styles.channel_logo_wrapper}
                      data-active={!selectedChannelCode}
                      onClick={() => onFilterSelection && onFilterSelection(undefined)}
                    >
                      {channels && channels?.length > 0 && (
                        <>
                          <div className={styles.circular_halo} data-active="neutral">
                            <Layers2Icon size={16} color={carterColors['text-700']} />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <SocialBudgetCard title={budgetTitle} budget={budget} />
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
