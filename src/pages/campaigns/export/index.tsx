import React from 'react';
import { NextPageWithLayout, PageType } from '@/types/common';
import DataLayout from '@/layouts/data-layout/data-layout.component';
import CampaignExportContainer from '@/modules/campaigns/container/campaign-export.container';

const CampaignExportPage: NextPageWithLayout = () => {
  return <CampaignExportContainer />;
};

CampaignExportPage.getLayout = (page: PageType) => {
  return <DataLayout title="Export Campaigns">{page}</DataLayout>;
};

export default CampaignExportPage;
