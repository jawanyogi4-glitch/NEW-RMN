import {
  ReportScheduleFreq,
  ReportScheduleTime,
  Schedule,
  ScheduleInput,
  SectionType,
  UserAdvanced,
  UsersAdvancedQueryVariables,
} from 'types';
import { DatePicker, Drawer, Select, showSnackbar, Typography } from 'carter-dsl';
import { useFormik } from 'formik';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import unionBy from 'lodash/unionBy';
import { getTimeFrequencies, REPORTING_FREQUENCIES } from '@/common/picker-options';
import UsersService from '@/services/users/users.service';
import logger from '@/common/logger';
import ReportService from '@/services/reports/reports.service';
import { BOOLEAN_ENUM, DATE_FORMAT } from '@/common/constants';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser from '@/lib/date-time-parser';
import { getReportRecipientsColumns, getReportTypeLabel } from '../../helper/report-list.helper';
import styles from '../../styles/drawers/report-schedule-drawer-edit.module.scss';
import stackedStyles from '../../styles/drawers/stacked-drawer.module.scss';
import ReportRadioGroup from '../forms/common/report-radio-group.component';
import ReportEntitySelect from '../forms/common/report-entity-select.component';

interface IReportScheduleDrawerEdit {
  open: boolean;
  schedule?: Schedule | null;
  handleClose: () => void;
  handleComplete: () => void;
}

type FormInput = Omit<ScheduleInput, 'recipientIds'> & { recipientIds: UserAdvanced[] };

const FORM_ID = 'edit-report-schedule-form';

/** End of day in the schedule's own naming, kept as a plain string because the API is timezone-less here. */
const END_OF_DAY_FORMAT = 'YYYY-MM-DDT23:59:59';

const ReportScheduleDrawerEdit: React.FC<IReportScheduleDrawerEdit> = props => {
  const { open, schedule, handleClose, handleComplete } = props;
  const { timeZone } = useAccount();
  const userService = useMemo(() => new UsersService(), []);
  const reportService = useMemo(() => new ReportService(), []);

  const [initialValues, setInitialValues] = useState<Partial<FormInput & { hasScheduleEndDate: boolean }>>({
    hasScheduleEndDate: schedule?.hasScheduleEndDate ?? false,
    scheduleFrequency: schedule?.scheduleFrequency?.toUpperCase() || ReportScheduleFreq.Daily,
    scheduleEndDate: schedule?.scheduleEndDate,
    scheduleTime: schedule?.scheduleTime || ReportScheduleTime.Daily_0000,
    recipientIds: [],
    recipientEmails: schedule?.recipientEmails,
  });

  const [usersList, setUsersList] = useState<UserAdvanced[]>([]);

  const [userFilters, setUserFilters] = useState<UsersAdvancedQueryVariables>({
    page: 1,
    pageSize: 20,
    filters: {
      section: SectionType.Reporting,
    },
    sort: '+name',
  });

  const {
    data: usersListItem,
    isLoading,
    isValidating,
  } = useSWR(
    {
      key: 'getAllUsersSchedule',
      userFilters,
    },
    payload => userService.getAllUsers(payload.userFilters, { silent: true }),
    {
      onSuccess: response => {
        const formattedList = (response?.data?.usersAdvanced?.content as UserAdvanced[]) || [];
        setUsersList(prev => (userFilters.page === 1 ? formattedList : unionBy(prev, formattedList, 'id')));
      },
    },
  );

  useSWR(
    { key: 'schedule', id: schedule?.id },
    payload => (payload.id ? reportService.getScheduleById({ id: payload.id }) : undefined),
    {
      onSuccess: async response => {
        if (response?.scheduleById) {
          const {
            id: _id,
            accountId: _accountId,
            ownerId: _ownerId,
            ownerName: _ownerName,
            createdAt: _createdAt,
            updatedAt: _updatedAt,
            __typename: ___typename,
            ...prevData
          } = response?.scheduleById;

          if (Number(prevData.recipientIds?.length) > 0) {
            const users = await userService.getUsersByIds({
              ids: prevData.recipientIds as string[],
              section: SectionType.Reporting,
            });
            if (Number(users?.data?.usersAdvancedByIds?.length) > 0) {
              (prevData as any).recipientIds = (users?.data?.usersAdvancedByIds as UserAdvanced[]) ?? [];
            }
          } else {
            prevData.recipientIds = [];
          }

          prevData.seats = prevData?.seats?.map(({ __typename, ...rest }) => rest) ?? [];

          setInitialValues(
            prev =>
              ({
                ...prev,
                ...prevData,
              } as FormInput),
          );
        }
      },
    },
  );

  const { values, dirty, isValid, setFieldValue, setValues, handleSubmit } = useFormik({
    initialValues,
    enableReinitialize: true,
    onSubmit: async formValues => {
      // TODO: TO be Replaced with ScheduleInput
      const payload: any = {
        ...formValues,
        scheduleEndDate: formValues?.hasScheduleEndDate ? formValues?.scheduleEndDate : null,
        recipientIds:
          Number(formValues?.recipientIds?.length) > 0 ? formValues?.recipientIds?.map(item => item.id) : null,
        recipientEmails:
          Number(formValues?.recipientIds?.length) > 0
            ? formValues?.recipientIds?.map(item => item.email as string)
            : null,
      };
      try {
        const reportDataUpdated = await reportService.updateSchedule(Number(schedule?.id), payload);
        if (reportDataUpdated?.data?.updateSchedule?.id) {
          showSnackbar({ message: 'Schedule updated successfully', type: 'success' });
          handleComplete();
        }
      } catch (e) {
        logger.error(e);
      }
    },
  });

  const columns = getReportRecipientsColumns();

  return (
    <Drawer
      open={open}
      drawerWidth="sm"
      className={stackedStyles.stacked_panel}
      onOpenChange={nextOpen => {
        if (!nextOpen) handleClose();
      }}
      header={{
        title: 'Edit Schedule',
        description: 'Update when this report runs and who receives it',
        onClose: handleClose,
      }}
      actions={[
        { children: 'Cancel', variant: 'secondary', onClick: handleClose },
        {
          children: 'Update Schedule',
          variant: 'primary',
          type: 'submit',
          form: FORM_ID,
          disabled: !dirty || !isValid,
        },
      ]}
    >
      <div className={styles.container}>
        <section className={styles.info_container}>
          <Typography variant="heading-medium">Report Details</Typography>
          <div className={styles.row}>
            <div className={styles.field}>
              <Typography variant="label-default" className={styles.field_label}>
                Name
              </Typography>
              <Typography variant="body-strong" length={40}>
                {schedule?.name || '--'}
              </Typography>
            </div>
            <div className={styles.field}>
              <Typography variant="label-default" className={styles.field_label}>
                Report Type
              </Typography>
              <Typography variant="body-strong" length={40}>
                {getReportTypeLabel(schedule?.type)}
              </Typography>
            </div>
          </div>
        </section>

        <form id={FORM_ID} className={styles.form_container} onSubmit={handleSubmit} noValidate>
          <Typography variant="heading-medium">Scheduling</Typography>
          <div className={styles.row}>
            <Select
              type="single"
              readOnly
              placeholder="Select frequency"
              label={{ label: 'Frequency', required: true }}
              value={values?.scheduleFrequency as string}
              list={{ options: REPORTING_FREQUENCIES }}
              onValueChange={value => {
                const scheduleFrequency = value as ReportScheduleFreq;
                if (!scheduleFrequency) return;
                setValues(prev => ({
                  ...prev,
                  scheduleFrequency,
                  scheduleTime: getTimeFrequencies(scheduleFrequency)?.[0]?.value,
                }));
              }}
            />
            <Select
              type="single"
              readOnly
              placeholder="Select time"
              label={{
                label: 'When',
                required: true,
                tooltip: 'Time at which the scheduled report will be generated',
              }}
              value={values?.scheduleTime as string}
              list={{ options: getTimeFrequencies(values?.scheduleFrequency as ReportScheduleFreq) }}
              onValueChange={value => setFieldValue('scheduleTime', value)}
            />
          </div>

          <div className={styles.end_date_container}>
            <ReportRadioGroup
              label="Report will run till"
              tooltip="End date for generating the Scheduled Report"
              options={[
                { label: 'No End Date', value: BOOLEAN_ENUM.NO },
                { label: 'Set up End Date', value: BOOLEAN_ENUM.YES },
              ]}
              value={values?.hasScheduleEndDate ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
              onValueChange={newValue => {
                const hasScheduleEndDate = newValue === BOOLEAN_ENUM.YES;
                setValues(prev => ({
                  ...prev,
                  hasScheduleEndDate,
                  ...(hasScheduleEndDate && {
                    scheduleEndDate: DateTimeParser().format(END_OF_DAY_FORMAT),
                  }),
                }));
              }}
            />
            {values?.hasScheduleEndDate && (
              <DatePicker
                placeholder="Select end date"
                minimumDate={DateTimeParser.tz(timeZone).toDate()}
                formatDate={date => DateTimeParser(date).format(DATE_FORMAT.MMM_DD_YYYY)}
                value={values?.scheduleEndDate ? DateTimeParser(values.scheduleEndDate).toDate() : null}
                onDateChange={date => {
                  if (date) {
                    setFieldValue('scheduleEndDate', DateTimeParser(date).format(END_OF_DAY_FORMAT));
                  }
                }}
              />
            )}
          </div>

          <ReportEntitySelect<UserAdvanced>
            label="Select Report Recipients"
            placeholder="Search Users"
            columns={columns}
            options={usersList}
            selected={values?.recipientIds ?? []}
            loading={isLoading || isValidating}
            hasNextPage={Number(usersListItem?.data.usersAdvanced.totalCount) > Number(usersList.length)}
            getRowLabel={row => row.name ?? row.email ?? String(row.id)}
            onSelectionChange={selected => setFieldValue('recipientIds', selected)}
            onSearch={search =>
              setUserFilters(prev => ({
                ...prev,
                page: 1,
                filters: {
                  ...prev.filters,
                  search,
                },
              }))
            }
            onLoadMore={() =>
              setUserFilters(prev => ({
                ...prev,
                page: Number(prev.page) + 1,
              }))
            }
          />
        </form>
      </div>
    </Drawer>
  );
};

export default ReportScheduleDrawerEdit;
