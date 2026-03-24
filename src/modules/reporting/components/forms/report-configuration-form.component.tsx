import { Maybe, ReportType, UserAdvanced } from 'types';
import { useFormikContext } from 'formik';
import { TReportForm } from '../../helper/report';
import CampaignReportForm from './types/report-campaign-form.component';
import AdItemReportForm from './types/report-ad-item-form.component';
import CreativeReportForm from './types/report-creative-form.component';
import WalletReportForm from './types/report-wallet-form.component';
import FinancialReportForm from './types/report-financial-form.component';
import InventoryReportForm from './types/report-inventory-form.component';
import InventoryKeywordsReportForm from './types/report-inventory-keywords-form.component';
import ShareOfVoiceReportForm from './types/report-share-of-voice-form.component';
import YieldGroupReportForm from './types/report-yield-group-form.component';
import SSPGroupReportForm from './types/report-ssp-group-form.component';
import UnifiedCampaignReportForm from './types/report-unified-campaign-form.component';
import ReportChanelLevelAdItemForm from './types/report-channel-level-ad-item-form.component';
import UnifiedCreativeReportForm from './types/report-unified-creative-form.component';
import ReportCarterCampaignLevel from './types/report-carter-campaign-level.component';
import UnifiedAdItemReportForm from './types/report-unified-ad-item-form.component';
import ReportCarterAdItemLevel from './types/report-carter-ad-item-level.component';
import ReportCarterCreativeLevel from './types/report-carter-creative-level.component';
import ReportCarterDealId from './types/report-carter-deal-id.component';

interface IReportConfigurationForm {
  currentUser?: Maybe<UserAdvanced>;
  isEditMode?: boolean;
}

const ReportConfigurationForm: React.FC<IReportConfigurationForm> = props => {
  const { currentUser, isEditMode } = props;
  const {
    values: { type },
  } = useFormikContext<TReportForm>();

  switch (type) {
    case ReportType.Campaign:
      return <CampaignReportForm currentUser={currentUser} isEditMode={isEditMode} />;
    case ReportType.AdItem:
      return <AdItemReportForm currentUser={currentUser} isEditMode={isEditMode} />;
    case ReportType.Creative:
      return <CreativeReportForm currentUser={currentUser} isEditMode={isEditMode} />;
    case ReportType.Wallet:
      return <WalletReportForm currentUser={currentUser} isEditMode={isEditMode} />;
    case ReportType.ShareOfVoice:
      return <ShareOfVoiceReportForm currentUser={currentUser} isEditMode={isEditMode} />;
    case ReportType.Financial:
      return <FinancialReportForm currentUser={currentUser} isEditMode={isEditMode} />;
    case ReportType.Inventory:
      return <InventoryReportForm />;
    case ReportType.InventoryKeywordCategory:
      return <InventoryKeywordsReportForm />;
    case ReportType.YieldGroup:
      return <YieldGroupReportForm />;
    case ReportType.SupplySidePlatformProvider:
      return <SSPGroupReportForm />;
    case ReportType.UnifiedCampaign:
      return <UnifiedCampaignReportForm currentUser={currentUser} isEditMode={isEditMode} />;
    case ReportType.UnifiedAdItem:
      return <UnifiedAdItemReportForm currentUser={currentUser} isEditMode={isEditMode} />;
    case ReportType.UnifiedCreative:
      return <UnifiedCreativeReportForm currentUser={currentUser} isEditMode={isEditMode} />;
    case ReportType.ChannelLevelAdItem:
      return <ReportChanelLevelAdItemForm currentUser={currentUser} isEditMode={isEditMode} />;
    case ReportType.CarterCampaignLevel:
      return <ReportCarterCampaignLevel currentUser={currentUser} isEditMode={isEditMode} />;
    case ReportType.CarterAdItemLevel:
      return <ReportCarterAdItemLevel currentUser={currentUser} isEditMode={isEditMode} />;
    case ReportType.CarterCreativeLevel:
      return <ReportCarterCreativeLevel currentUser={currentUser} isEditMode={isEditMode} />;
    case ReportType.Deal:
      return <ReportCarterDealId />;
    default:
      return <div />;
  }
};

export default ReportConfigurationForm;
