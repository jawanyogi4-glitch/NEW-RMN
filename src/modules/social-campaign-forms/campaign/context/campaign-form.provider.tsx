import React, { useEffect, useMemo, useState } from 'react';
import { Formik, FormikHelpers } from 'formik';
import { useRouter } from 'next/router';
import useSWR from 'swr';
import { CampaignObjective } from 'types';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import useUser from '@/contexts/user-data/user-data.hook';
import { unifiedCampaignEditSchema, unifiedCampaignSchema } from '@/common/schemas/unified-campaign-schema.yup';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { USER_TYPE } from '@/common/constants';
import UsersService from '@/services/users/users.service';
import { UserDropDownItem } from '@/types/users';
import { budgetDivideByHundred } from '@/common/social.helper';
import { IUnifiedCampaignFormProvider, UnifiedCampaignFormInput } from '../helper/campaign-form.type';

export const UnifiedCampaignFormProvider: React.FC<IUnifiedCampaignFormProvider> = props => {
  const { children, onSubmit = () => {}, onReset } = props;
  const router = useRouter();
  const { user } = useUser();
  const { timeZone } = useAccount();
  const campaignService = useMemo(() => new UnifiedCampaignService(), []);
  const userService = useMemo(() => new UsersService(), []);
  const isEditMode = Boolean(router.query.campaignId);
  const getDefaultDates = () => {
    const startDate = DateTimeParser.tz(timeZone).add(1, 'hour').set('minute', 0).set('seconds', 0).set('milliseconds', 0);
    const endDate = DateTimeParser.tz(timeZone).add(2, 'hour').set('minute', 0).set('seconds', 0).set('milliseconds', 0);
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
      userType: user?.userType || USER_TYPE.PUBLISHER,
    };
  });

  const { data } = useSWR(
    {
      key: 'offsite-campaign-details-by-id',
      id: router.query.campaignId as string,
    },
    payload =>
      payload.id ? campaignService.getUnifiedCampaignById(payload.id, { silent: true }) : undefined,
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
          currency: campaign?.currency as string,
          ownerName: campaign?.ownerName as string,
          userType: campaign?.ownerType || USER_TYPE.PUBLISHER,
          startDate: campaign?.startDate ? DateTimeParser.utc(campaign.startDate).tz(timeZone) : defaultStartDate,
          endDate: campaign?.endDate ? DateTimeParser.utc(campaign.endDate).tz(timeZone) : defaultEndDate,
        }));
      }
    }
    campaignData();
  }, [user, data, timeZone]);

  const handleCampaignSubmit = (
    values: UnifiedCampaignFormInput,
    formikHelpers: FormikHelpers<UnifiedCampaignFormInput>,
  ) => {
    const { ...rest } = values;

    let budgetValues = {};
    const updateValues = {
      ...rest,
      ...budgetValues,
      ...(values.managers?.length && {
        managers: values.managers.map((data: any) => data.id),
      }),
    };
    delete updateValues.brandName;
    onSubmit(updateValues, formikHelpers);
  };

  return (
    <Formik
      validationSchema={isEditMode ? unifiedCampaignEditSchema : unifiedCampaignSchema}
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
