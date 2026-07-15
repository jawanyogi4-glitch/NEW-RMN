import {
  ReportScheduleFreq,
  ReportScheduleTime,
  Schedule,
  ScheduleInput,
  SectionType,
  UserAdvanced,
  UsersAdvancedQueryVariables,
} from 'types';
import {
  Button,
  CarterDateRangePicker,
  CarterRadioGroup,
  CarterSelect,
  TabularAutocomplete,
  Typography,
} from 'shyftlabs-dsl';
import { useFormik } from 'formik';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import unionBy from 'lodash/unionBy';
import PageHeader from '@/components/page-header/page-header.component';
import { CloseIcon } from '@/lib/icons';
import { LabelToolTip } from '@/components/tooltip';
import { getTimeFrequencies, REPORTING_FREQUENCIES } from '@/common/picker-options';
import UsersService from '@/services/users/users.service';
import logger from '@/common/logger';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import useAlert from '@/contexts/alert/alert.hook';
import ReportService from '@/services/reports/reports.service';
import { BOOLEAN_ENUM } from '@/common/constants';
import useAccount from '@/contexts/account/account-data.hook';
import DateTimeParser from '@/lib/date-time-parser';
import Field from '@/components/field/field.component';
import { getReportRecipientsColumns, getReportTypeLabel } from '../../helper/report-list.helper';
import styles from '../../styles/drawers/report-schedule-drawer-edit.module.scss';

interface IReportScheduleDrawerEdit {
  schedule: Schedule;
  handleClose: () => void;
  handleComplete: () => void;
}

type FormInput = Omit<ScheduleInput, 'recipientIds'> & { recipientIds: UserAdvanced[] };

const ReportScheduleDrawerEdit: React.FC<IReportScheduleDrawerEdit> = props => {
  const { schedule, handleClose, handleComplete } = props;
  const { showAlert } = useAlert();
  const { timeZone } = useAccount();
  const userService = useMemo(() => new UsersService(), []);
  const reportService = useMemo(() => new ReportService(), []);

  const [initialValues, setInitialValues] = useState<Partial<FormInput & { hasScheduleEndDate: any }>>({
    hasScheduleEndDate: schedule?.hasScheduleEndDate,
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
          showAlert(`Schedule updated successfully`, AlertVariant.SUCCESS);
          handleComplete();
        }
      } catch (e) {
        logger.error(e);
      }
    },
  });

  const columns = getReportRecipientsColumns();

  return (
    <div className={styles.container}>
      <PageHeader title="Edit Schedule" ActionComponent={() => <CloseIcon onClick={handleClose} />} />
      <div className={styles.info_container}>
        <Typography variant="body-large-semibold" verticalPadding="14px">
          Report Details
        </Typography>
        <div className={styles.row}>
          <div className={styles.field}>
            <Typography variant="body-regular">Name</Typography>
            <Typography variant="body-bold">
              <LabelToolTip label={schedule?.name} />
            </Typography>
          </div>
          <div className={styles.field}>
            <Typography variant="body-regular">Report Type</Typography>
            <Typography variant="body-bold">{getReportTypeLabel(schedule?.type)}</Typography>
          </div>
        </div>
      </div>

      <form className={styles.form_container} onSubmit={handleSubmit}>
        <div className={styles.fields_container}>
          <Typography variant="body-large-semibold" verticalPadding="14px">
            Scheduling
          </Typography>
          <div className={styles.row}>
            <Field label="Frequency" required>
              <CarterSelect
                options={REPORTING_FREQUENCIES}
                value={values?.scheduleFrequency as string}
                id="frequency"
                width="100%"
                onChange={({ target }) => {
                  const scheduleFrequency = target.value as ReportScheduleFreq;
                  const scheduleTime = getTimeFrequencies(scheduleFrequency)?.[0]?.value;
                  setValues(prev => ({
                    ...prev,
                    scheduleTime,
                    scheduleFrequency,
                  }));
                }}
              />
            </Field>

            <Field label="When" required moreInfo="Time at which the scheduled report will be generated">
              <CarterSelect
                options={getTimeFrequencies(values?.scheduleFrequency as ReportScheduleFreq)}
                id="when"
                width="100%"
                value={values?.scheduleTime as string}
                onChange={({ target }) => {
                  setFieldValue('scheduleTime', target.value);
                }}
              />
            </Field>
          </div>
          <div className={styles.field}>
            <Field label="Report will run till" moreInfo="End date for generating the Scheduled Report">
              <div className={styles.row}>
                <CarterRadioGroup
                  radioFirst
                  options={[
                    { label: 'No End Date', value: BOOLEAN_ENUM.NO },
                    {
                      label: 'Set up End Date ',
                      value: BOOLEAN_ENUM.YES,
                    },
                  ]}
                  value={values?.hasScheduleEndDate ? BOOLEAN_ENUM.YES : BOOLEAN_ENUM.NO}
                  onValueChange={newValue => {
                    setValues(prev => ({
                      ...prev,
                      hasScheduleEndDate: newValue === BOOLEAN_ENUM.YES,
                      ...(newValue === BOOLEAN_ENUM.YES && {
                        scheduleEndDate: DateTimeParser().format('YYYY-MM-DDT23:59:59'),
                      }),
                    }));
                  }}
                />
                {values?.hasScheduleEndDate && (
                  <CarterDateRangePicker
                    mode="single"
                    timeZone={timeZone}
                    withTimezone
                    calendarProps={{
                      datePicker: {
                        disablePast: true,
                        format: 'MM/DD/YYYY',
                        views: ['year', 'day'],
                      },
                    }}
                    onChange={value => {
                      setFieldValue('scheduleEndDate', value.date.format('YYYY-MM-DDT23:59:59'));
                    }}
                    value={{
                      date: values?.scheduleEndDate ? DateTimeParser(values?.scheduleEndDate) : DateTimeParser(),
                    }}
                  />
                )}
              </div>
            </Field>
          </div>
          <div className={styles.field}>
            <Field label="Select Report Recipients">
              <TabularAutocomplete
                inputProps={{
                  placeholder: 'Search Users',
                }}
                enableRowSelection
                options={usersList}
                columns={columns}
                loading={isLoading || isValidating}
                selectedOptions={values?.recipientIds}
                hasNextPage={Number(usersListItem?.data.usersAdvanced.totalCount) > Number(usersList.length)}
                handleSearch={search =>
                  setUserFilters(prev => ({
                    ...prev,
                    page: 1,
                    filters: {
                      ...prev.filters,
                      search,
                    },
                  }))
                }
                onScroll={() => {
                  const currentLength = usersList.length;
                  const totalCount = usersListItem?.data?.usersAdvanced?.totalCount;
                  if (!isLoading && Number(totalCount) > currentLength) {
                    setUserFilters(prev => ({
                      ...prev,
                      page: Number(prev.page) + 1,
                    }));
                  }
                }}
                onSelectionChange={selected => setFieldValue('recipientIds', selected)}
              />
            </Field>
          </div>
        </div>
        <div className={styles.actions_container}>
          <Button label="Cancel" onClick={handleClose} variant="text-only" />
          <Button label="Update Schedule" type="submit" disabled={!dirty || !isValid} variant="tertiary" />
        </div>
      </form>
    </div>
  );
};

export default ReportScheduleDrawerEdit;
