import { Formik } from 'formik';
import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { Button, carterColors, CarterSelect, Typography } from 'shyftlabs-dsl';
import { CampaignType, ReportType, SectionType, UserAdvanced } from 'types';
import useSWR from 'swr';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import DateTimeParser from '@/lib/date-time-parser';
import useAccount from '@/contexts/account/account-data.hook';
import { addReportingSchema } from '@/common/schemas/report-schema.yup';
import PageHeader from '@/components/page-header/page-header.component';
import ROUTES from '@/common/routes';
import useUser from '@/contexts/user-data/user-data.hook';
import UsersService from '@/services/users/users.service';
import Field from '@/components/field/field.component';
import ReportService from '@/services/reports/reports.service';
import { isDateRangeAllowed } from '@/common/helpers';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import logger from '@/common/logger';
import useAlert from '@/contexts/alert/alert.hook';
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
  const { showAlert } = useAlert();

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

  useSWR(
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
          showAlert(`Report can be generated for a maximum of ${reportMaxDuration} days.`, AlertVariant.ERROR);
          return;
        }
        if (isEditMode) {
          reportData = await reportService.updateReport(reportId, payload);
        } else {
          reportData = await reportService.createReport(payload);
        }
      }
      if (reportData?.data?.createReport?.id || reportData?.data?.createSchedule?.id) {
        showAlert(`Report created successfully`, AlertVariant.SUCCESS);
      } else {
        showAlert(`Report updated successfully`, AlertVariant.SUCCESS);
      }
      const isOffsiteReport = formValues.campaignType === CampaignType.Offsite;
      router.push({ pathname: ROUTES.REPORT.BASE, ...(isOffsiteReport && { query: { tab: 'offsite-report' } }) });
    } catch (e) {
      logger.error(e);
    }
  };

  return (
    <Formik
      initialValues={initialValues}
      validationSchema={addReportingSchema}
      onSubmit={handleFormSubmit}
      enableReinitialize
    >
      {({ values, isValid, dirty, handleSubmit, setValues }) => (
        <form className={styles.container} onSubmit={handleSubmit}>
          <PageHeader
            title={isEditMode ? 'Update Report' : 'Create Report'}
            ActionComponent={() => (
              <div className={styles.form_actions}>
                <Button label="Discard" variant="text-only" type="button" size="small" onClick={() => router.back()} />
                <Button
                  disabled={!dirty || !isValid}
                  label={reportId ? 'Update Report' : 'Generate Report'}
                  iconPosition="left"
                  type="submit"
                  variant="primary"
                  size="small"
                />
              </div>
            )}
          />
          <div className={styles.body_container}>
            <div className={styles.section_container}>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                Report Detail
              </Typography>
              <ReportDetailsForm isEditMode={isEditMode} />
            </div>

            <div className={styles.section_container}>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                Report Type
              </Typography>
              {platformScope.both && hasSocialCampaignAccess && !isEditMode && (
                <Field label="Campaign Type" required className={styles.fields_container}>
                  <ReportRadioGroup
                    options={[
                      {
                        label: 'On-Site Campaigns',
                        value: CampaignType.Standard,
                      },
                      {
                        label: 'Off-Site Campaigns',
                        value: CampaignType.Offsite,
                      },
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
                </Field>
              )}
              <Field label="Report Type" required className={styles.fields_container}>
                <CarterSelect
                  id="report-type"
                  width="100%"
                  value={values.type}
                  testId="reporting-type-dropdown"
                  optionTestId="reporting-type-option"
                  onChange={({ target }) => {
                    setValues(prev => ({
                      ...prev,
                      ...REPORT_INITIAL_VALUES,
                      name: prev.name,
                      schedule: prev.schedule,
                      campaignType: prev.campaignType,
                      email: prev.email,
                      type: target.value as ReportType,
                    }));
                  }}
                  options={getReportTypeFilterOptions(permission, {
                    enableYieldManagement,
                    campaignType: values.campaignType,
                  }).filter(item => item.value !== 'all')}
                />
              </Field>
            </div>

            <div className={styles.section_container}>
              {![
                ReportType.CreditCardTransaction,
                ReportType.CreditCardWallet,
                ReportType.CarterCampaignLevel,
                ReportType.CarterAdItemLevel,
                ReportType.CarterCreativeLevel,
                ReportType.ChannelLevelAdItem,
              ].includes(values.type) && (
                <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                  Report Configuration
                </Typography>
              )}
              <ReportConfigurationForm currentUser={currentUser as UserAdvanced} isEditMode={isEditMode} />
              <ReportRecipientsForm />
            </div>
          </div>
        </form>
      )}
    </Formik>
  );
};

ReportForm.getLayout = page => <InternalLayout head={{ title: 'Reporting' }}>{page}</InternalLayout>;

export default ReportForm;
