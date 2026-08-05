import { Button, carterColors, CarterTabs, CarterTabType, Typography } from 'shyftlabs-dsl';
import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { mutate } from 'swr';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import { Popover } from '@/lib/material-ui';
import useUser from '@/contexts/user-data/user-data.hook';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import { DownloadIcon, PlusIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import { useQueryHelper } from '@/common/query-helper.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { PlatformScope } from '@/common/constants';
import CreativeList from '../component/creative-list.component';
import TemplateList from '../component/template-list.component';
import styles from '../styles/creatives.module.scss';
import MediaLibraryListComponent from '../component/media-library-list.component';
import CarterBidderTemplatesList from '../component/carter-bidder-templates-list.component';
import MediaLibraryImportDrawerContainer from './media-library-import.container';

const Creatives: NextPageWithLayout = () => {
  const router = useRouter();
  const { permission } = useUser();
  const { enableMediaLibrary, enableSocialCampaign } = useFeatureFlag();
  const { platformScope } = useAccountFeatures();
  const { currentTab, handleTabChange } = useTabChangeHelper();

  const { getQueriesForAPI } = useQueryHelper();

  const filters = getQueriesForAPI([
    { key: 'pageNo', defaultValue: 1 },
    { key: 'pageSize', defaultValue: 10 },
    { key: 'search' },
    { key: 'advertiserId' },
    { key: 'dimension' },
    { key: 'sizeTypeId' },
    { key: 'sortType', defaultValue: '+' },
    { key: 'sortBy', defaultValue: 'name' },
  ] as const);

  const [isMediaImportVisible, setIsMediaImportVisible] = useState<boolean>(false);

  const anchorElement = useRef<HTMLButtonElement | null>(null);

  const handleMediaImportClose = () => {
    setIsMediaImportVisible(false);
  };

  const handleMediaImportComplete = async () => {
    await mutate({ key: 'media-library-list', filters });
    handleMediaImportClose();
  };

  const hasTemplateEditAccess = permission?.CREATIVE_TEMPLATE.fullAccess;
  const hasTemplateViewAccess = permission?.CREATIVE_TEMPLATE.viewAccess;

  /** Same pattern as Off-site Cohorts in `audiences.container.tsx`. */
  const hasSocialCampaignAccess = enableSocialCampaign && !permission?.OFFSITE_CAMPAIGNS.noAccess;

  const tabs = useMemo(() => {
    const baseTabs: Array<CarterTabType> = [];
    if (platformScope.onsite) {
      baseTabs.push({
        title: 'Creatives',
        component: CreativeList,
        'data-testid': 'creative-section',
      });
      if (hasTemplateEditAccess || hasTemplateViewAccess) {
        baseTabs.push({
          title: 'Templates',
          component: TemplateList,
          'data-testid': 'creative-templates-button',
        });
      }
    }
    if (platformScope.offsite && hasSocialCampaignAccess && (hasTemplateEditAccess || hasTemplateViewAccess)) {
      baseTabs.push({
        title: 'Unified Templates',
        component: CarterBidderTemplatesList,
        'data-testid': 'carter-bidder-templates-button',
      });
    }
    if (enableMediaLibrary && platformScope.onsite) {
      baseTabs.push({
        title: 'Media Library',
        component: MediaLibraryListComponent,
        'data-testid': 'media-library-button',
      });
    }
    return baseTabs;
  }, [
    enableMediaLibrary,
    enableSocialCampaign,
    hasTemplateEditAccess,
    hasTemplateViewAccess,
    permission,
    platformScope,
  ]);

  const isTemplateCTAVisible = useMemo(() => {
    const isTemplateTabActive = ['templates', 'unified templates'].includes(currentTab);
    const isDefaultTemplatePage = currentTab === null && tabs[0]?.title === 'Unified Templates';
    return hasTemplateEditAccess && (isTemplateTabActive || isDefaultTemplatePage);
  }, [hasTemplateEditAccess, currentTab, tabs]);

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Creatives Overview
        </Typography>
        {isTemplateCTAVisible && (
          <Button
            label="New Template"
            size="small"
            icon={<PlusIcon />}
            iconPosition="left"
            onClick={() =>
              router.push({
                pathname: ROUTES.CREATIVE.ADD_TEMPLATE,
                query: { destination: currentTab === 'templates' ? PlatformScope.OnSite : PlatformScope.OffSite },
              })
            }
            data-testid="creative-new-template-button"
          />
        )}
        {currentTab === 'media library' && (
          <Button
            label="Import Assets"
            size="small"
            icon={<DownloadIcon />}
            iconPosition="left"
            variant="secondary"
            onClick={event => {
              anchorElement.current = event.currentTarget;
              setIsMediaImportVisible(true);
            }}
            data-testid="creative-new-template-button"
          />
        )}
      </div>
      <div className={styles.body_container}>
        <CarterTabs tabs={tabs} noPadding variant="pill" activeTab={currentTab} onChange={handleTabChange} />
      </div>
      <Popover
        anchorEl={anchorElement.current}
        anchorOrigin={{
          horizontal: 'right',
          vertical: 'bottom',
        }}
        style={{ marginTop: 4, marginLeft: -4 }}
        open={isMediaImportVisible}
        onClose={handleMediaImportClose}
      >
        <MediaLibraryImportDrawerContainer
          handleImportComplete={handleMediaImportComplete}
          handleImportClose={handleMediaImportClose}
        />
      </Popover>
    </div>
  );
};

Creatives.getLayout = page => <InternalLayout head={{ title: 'Creatives Overview' }}>{page}</InternalLayout>;

export default Creatives;
