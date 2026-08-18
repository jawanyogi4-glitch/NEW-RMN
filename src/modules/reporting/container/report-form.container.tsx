import { Formik } from 'formik';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { Button, PageHeader, SectionCard, Select, showSnackbar } from 'carter-dsl';
import { CampaignType, ReportType, SectionType, UserAdvanced } from 'types';
import useSWR from 'swr';
import { FileChartColumnIcon, NewspaperIcon, SquarePlayIcon, WrenchIcon } from 'lucide-react';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { addReportingSchema } from '@/common/schemas/report-schema.yup';
import ROUTES from '@/common/routes';
import useUser from '@/contexts/user-data/user-data.hook';
import UsersService from '@/services/users/users.service';
import ReportService from '@/services/reports/reports.service';
import { isDateRangeAllowed } from '@/common/helpers';
import logger from '@/common/logger';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import { getReportTypeFilterOptions } from '../helper/report-list.helper';
import styles from '../styles/report-form.module.scss';
import { constructEditReportPayload, createReportPayload, REPORT_INITIAL_VALUES } from '../helper/create-report.helper';
import ReportDetailsForm from '../components/forms/report-details-form.component';
import ReportConfigurationForm from '../components/forms/report-configuration-form.component';
import ReportRecipientsForm from '../components/forms/common/report-recipients-form.component';
import { TReportForm } from '../helper/report';
import ReportRadioGroup from '../components/forms/common/report-radio-group.component';
import { ReportingTabs } from '../common/reporting.common';

/** Unified report types whose configuration is a channel/campaign filter rather than metric selection. */
const CHANNEL_FILTER_REPORT_TYPES = [
  ReportType.CarterCampaignLevel,
  ReportType.CarterAdItemLevel,
  ReportType.CarterCreativeLevel,
  ReportType.ChannelLevelAdItem,
];

const ReportForm: NextPageWithLayout = () => {
  const router = useRouter();
  const { query } = router;
  const reportId = query.id as string;
  const isEditMode = !!reportId;
  const { user, isAdvertiser, permission } = useUser();
  const { reportMaxDuration } = useConfigs();
  const { enableYieldManagement, enableSocialCampaign } = useFeatureFlag();
  const { timeZone } = useAccount();
  const { platformScope } = useAccountFeatures();

  const hasSocialCampaignAccess = enableSocialCampaign && !permission?.OFFSITE_CAMPAIGNS.noAccess;

  const userService = useMemo(() => new UsersService(), []);
  const reportService = useMemo(() => new ReportService(), []);

  const initialReportState = useMemo(() => {
    if (platformScope.onsite) {
      return {
        campaignType: CampaignType.Standard,
        type: ReportType.Campaign,
      };
    }
    return {
      campaignType: CampaignType.Offsite,
      type: ReportType.ChannelLevelAdItem,
    };
  }, [platformScope]);

  const [initialValues, setInitialValues] = useState<typeof REPORT_INITIAL_VALUES>({
    ...REPORT_INITIAL_VALUES,
    ...initialReportState,
    schedule: {
      ...REPORT_INITIAL_VALUES.schedule,
      reportPeriodStart: DateTimeParser.tz(timeZone).startOf('day'),
      reportPeriodEnd: DateTimeParser.tz(timeZone).endOf('day'),
      scheduleEndDate: DateTimeParser.tz(timeZone).endOf('day'),
    },
  });

  const { isLoading, isValidating } = useSWR(
    { key: 'getReportById', reportId },
    payload => (payload.reportId ? reportService.getReportById({ id: payload.reportId }) : undefined),
    {
      onSuccess: async response => {
        if (response?.reportById) {
          const editReportPayload = await constructEditReportPayload({
            initialValues,
            report: response?.reportById as any,
            timeZone,
          });
          setInitialValues(prev => ({ ...prev, ...editReportPayload }));
        }
      },
    },
  );

  const { data: currentUserById } = useSWR({ key: 'current-user-advanced', id: user?.id, isAdvertiser }, payload =>
    payload.id && payload.isAdvertiser
      ? userService.getUserById({ id: payload.id, section: SectionType.Reporting })
      : undefined,
  );

  const currentUser = currentUserById?.data?.userAdvancedById;

  const handleFormSubmit = async (formValues: TReportForm) => {
    const payload = createReportPayload(formValues);
    const isScheduleReport = formValues.schedule.allowCreateSchedule;
    try {
      let reportData;
      if (isScheduleReport) {
        reportData = await reportService.createSchedule(payload);
      } else {
        if (
          !isDateRangeAllowed({
            startDate: formValues?.schedule?.reportPeriodStart,
            endDate: formValues?.schedule?.reportPeriodEnd,
            maxAllowedRange: reportMaxDuration,
          })
        ) {
          showSnackbar({
            message: `Report can be generated for a maximum of ${reportMaxDuration} days.`,
            type: 'error',
          });
          return;
        }
        if (isEditMode) {
          reportData = await reportService.updateReport(reportId, payload);
        } else {
          reportData = await reportService.createReport(payload);
        }
      }
      if (reportData?.data?.createReport?.id || reportData?.data?.createSchedule?.id) {
        showSnackbar({ message: 'Report created successfully', type: 'success' });
      } else {
        showSnackbar({ message: 'Report updated successfully', type: 'success' });
      }
      const isOffsiteReport = formValues.campaignType === CampaignType.Offsite;
      router.push({
        pathname: ROUTES.REPORT.BASE,
        ...(isOffsiteReport && { query: { tab: ReportingTabs.UNIFIED } }),
      });
    } catch (e) {
      logger.error(e);
    }
  };

  const pageTitle = isEditMode ? 'Update Report' : 'Create Report';

  return (
    <Formik
      initialValues={initialValues}
      validationSchema={addReportingSchema}
      onSubmit={handleFormSubmit}
      enableReinitialize
    >
      {({ values, isValid, dirty, handleSubmit, setValues }) => {
        const showCampaignTypeSelector = platformScope.both && hasSocialCampaignAccess && !isEditMode;
        const isChannelFilterType = CHANNEL_FILTER_REPORT_TYPES.includes(values.type);

        return (
          <form className={styles.container} onSubmit={handleSubmit} noValidate>
            <PageHeader
              title={pageTitle}
              sticky
              loading={isLoading || isValidating}
              description="Configure the data, period, and delivery for this report."
              onBack={() => router.back()}
              breadcrumbs={[{ label: 'Reporting', href: ROUTES.REPORT.BASE }, { label: pageTitle }]}
              actions={
                <div className={styles.form_actions}>
                  <Button type="button" variant="secondary" size="small" onClick={() => router.back()}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="small"
                    disabled={!dirty || !isValid}
                    data-testid={isEditMode ? 'reporting-update-button' : 'reporting-submit-button'}
                  >
                    {isEditMode ? 'Update Report' : 'Generate Report'}
                  </Button>
                </div>
              }
            />

            <SectionCard icon={<NewspaperIcon size={24} />} label="Report Detail">
              <ReportDetailsForm isEditMode={isEditMode} />
            </SectionCard>

            <SectionCard icon={<FileChartColumnIcon size={24} />} label="Report Type">
              <div className={styles.section_fields}>
                {showCampaignTypeSelector && (
                  <ReportRadioGroup
                    label="Campaign Type"
                    required
                    options={[
                      { label: 'On-Site Campaigns', value: CampaignType.Standard },
                      { label: 'Unified Campaigns', value: CampaignType.Offsite },
                    ]}
                    value={values.campaignType}
                    onValueChange={value => {
                      setValues(prev => ({
                        ...prev,
                        ...REPORT_INITIAL_VALUES,
                        name: prev.name,
                        schedule: prev.schedule,
                        email: prev.email,
                        campaignType: value,
                        type: value === CampaignType.Standard ? ReportType.Campaign : ReportType.ChannelLevelAdItem,
                      }));
                    }}
                  />
                )}
                <Select
                  type="single"
                  readOnly
                  placeholder="Select report type"
                  label={{ label: 'Report Type', required: true }}
                  value={values.type}
                  data-testid="reporting-type-dropdown"
                  list={{
                    options: getReportTypeFilterOptions(permission, {
                      enableYieldManagement,
                      campaignType: values.campaignType,
                    }).filter(item => item.value !== 'all'),
                  }}
                  onValueChange={value => {
                    setValues(prev => ({
                      ...prev,
                      ...REPORT_INITIAL_VALUES,
                      name: prev.name,
                      schedule: prev.schedule,
                      campaignType: prev.campaignType,
                      email: prev.email,
                      type: value as ReportType,
                    }));
                  }}
                />
              </div>
            </SectionCard>

            <SectionCard
              icon={isChannelFilterType ? <SquarePlayIcon size={24} /> : <WrenchIcon size={24} />}
              label={isChannelFilterType ? 'Channel Filter' : 'Report Configuration'}
            >
              <div className={styles.section_fields}>
                <ReportConfigurationForm currentUser={currentUser as UserAdvanced} isEditMode={isEditMode} />
                <ReportRecipientsForm />
              </div>
            </SectionCard>
          </form>
        );
      }}
    </Formik>
  );
};

ReportForm.getLayout = page => <InternalLayout head={{ title: 'Reporting' }}>{page}</InternalLayout>;

export default ReportForm;
