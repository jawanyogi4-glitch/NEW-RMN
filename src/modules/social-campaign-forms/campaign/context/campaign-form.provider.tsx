import React, { useEffect, useMemo, useState } from 'react';
import { Formik, FormikHelpers } from 'formik';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { CampaignObjective, UserType, Wallet } from 'types';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import useUser from '@/contexts/user-data/user-data.hook';
import { getUnifiedCampaignEditSchema, getUnifiedCampaignSchema } from '@/common/schemas/unified-campaign-schema.yup';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import UsersService from '@/services/users/users.service';
import { UserDropDownItem } from '@/types/users';
import { budgetDivideByHundred } from '@/common/social.helper';
import WalletService from '@/services/wallet/wallet.service';
import { IUnifiedCampaignFormProvider, UnifiedCampaignFormInput } from '../helper/campaign-form.type';

export const UnifiedCampaignFormProvider: React.FC<IUnifiedCampaignFormProvider> = props => {
  const { children, onSubmit = () => {}, onReset } = props;
  const router = useRouter();
  const { user } = useUser();
  const { timeZone } = useAccount();
  const { enableOffsiteWallet } = useFeatureFlag();
  const campaignService = useMemo(() => new UnifiedCampaignService(), []);
  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const userService = useMemo(() => new UsersService(), []);
  const walletService = useMemo(() => new WalletService(), []);
  const isEditMode = Boolean(router.query.campaignId);

  const validationSchema = useMemo(() => {
    return isEditMode
      ? getUnifiedCampaignEditSchema(enableOffsiteWallet)
      : getUnifiedCampaignSchema(enableOffsiteWallet);
  }, [isEditMode, enableOffsiteWallet]);

  const getDefaultDates = () => {
    const startDate = DateTimeParser.tz(timeZone)
      .add(1, 'hour')
      .set('minute', 0)
      .set('seconds', 0)
      .set('milliseconds', 0);
    const endDate = DateTimeParser.tz(timeZone)
      .add(2, 'hour')
      .set('minute', 0)
      .set('seconds', 0)
      .set('milliseconds', 0);
    return { startDate, endDate };
  };

  const [initialValues, setInitialValues] = useState<UnifiedCampaignFormInput>(() => {
    return {
      name: '',
      brandId: '',
      brandName: '',
      objective: CampaignObjective.Awareness,
      isOptimize: true,
      managers: [],
      mediaPlanId: '',
      timezone: timeZone,
      currency: 'USD',
      ownerName: `${user?.name} (You)` || '',
      userType: user?.userType || UserType.Publisher,
    };
  });

  const { data } = useSWR(
    {
      key: 'offsite-campaign-details-by-id',
      id: router.query.campaignId as string,
    },
    payload => (payload.id ? campaignService.getUnifiedCampaignById(payload.id, { silent: true }) : undefined),
  );

  useEffect(() => {
    async function campaignData() {
      const campaign = data?.data?.getUnifiedCampaign;
      if (campaign) {
        const { startDate: defaultStartDate, endDate: defaultEndDate } = getDefaultDates();
        let dataList: UserDropDownItem[] = [];
        if (Number(campaign.managers?.length) > 0) {
          const users = await userService.getUsersByIds({
            ids: campaign?.managers as string[],
          });
          const responseList = users?.data?.usersAdvancedByIds ?? [];
          dataList = responseList.map(item => ({
            label: item?.name as string,
            value: item?.id,
            id: item?.id as string,
          }));
        }

        let wallet: Wallet | undefined;
        if (campaign.walletId) {
          const response = await walletService.getWalletById(campaign.walletId);
          wallet = response?.walletById as Wallet;
        }

        const adItemsResponse = await adItemService.getUnifiedAdItemsList(
          {
            page: 1,
            pageSize: 1,
            filters: { campaignId: campaign.id as string },
          },
          { silent: true },
        );
        const hasAdItems = Number(adItemsResponse?.searchUnifiedAdItems?.totalCount ?? 0) > 0;

        setInitialValues(prev => ({
          ...prev,
          name: campaign?.name as string,
          brandId: campaign?.brandId as string,
          brandName: campaign?.brandName as string,
          objective: campaign?.objective as CampaignObjective,
          isOptimize: campaign?.isOptimize as boolean,
          managers: dataList as any,
          mediaPlanId: campaign?.mediaPlanId as string,
          timezone: campaign?.timezone as string,
          totalBudget: budgetDivideByHundred(campaign?.totalBudget),
          campaignTotalBudget: budgetDivideByHundred(campaign?.totalBudget),
          campaignWalletId: campaign?.walletId as string | undefined,
          campaignAllottedBudget: hasAdItems ? budgetDivideByHundred(campaign?.campaignAllottedBudget) : 0,
          hasAdItems,
          currency: campaign?.currency as string,
          ownerName: campaign?.ownerName as string,
          userType: campaign?.ownerType || UserType.Publisher,
          startDate: campaign?.startDate ? DateTimeParser.utc(campaign.startDate).tz(timeZone) : defaultStartDate,
          endDate: campaign?.endDate ? DateTimeParser.utc(campaign.endDate).tz(timeZone) : defaultEndDate,
          wallet,
        }));
      }
    }
    campaignData();
  }, [user, data, timeZone]);

  const handleCampaignSubmit = (
    values: UnifiedCampaignFormInput,
    formikHelpers: FormikHelpers<UnifiedCampaignFormInput>,
  ) => {
    const {
      wallet,
      brandName: _brandName,
      campaignTotalBudget: _campaignTotalBudget,
      campaignWalletId: _campaignWalletId,
      ...rest
    } = values;

    const updateValues = {
      ...rest,
      ...(values.managers?.length && {
        managers: values.managers.map((data: any) => data.id),
      }),
      ...(wallet?.id && { walletId: wallet.id }),
    };
    onSubmit(updateValues, formikHelpers);
  };

  return (
    <Formik
      validationSchema={validationSchema}
      initialValues={initialValues}
      enableReinitialize
      validateOnChange
      onReset={onReset}
      onSubmit={handleCampaignSubmit}
    >
      {children}
    </Formik>
  );
};
