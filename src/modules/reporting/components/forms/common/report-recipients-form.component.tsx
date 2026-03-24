import { CarterCheckbox, carterColors, TabularAutocomplete, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { ReportType, SectionType, UserAdvanced, UsersAdvancedQueryVariables } from 'types';
import unionBy from 'lodash/unionBy';
import UsersService from '@/services/users/users.service';
import { TReportForm } from '@/modules/reporting/helper/report';
import { getReportRecipientsColumns } from '@/modules/reporting/helper/report-list.helper';
import styles from '../../../styles/forms/common/report-recipients-form.module.scss';

const ReportRecipientsForm = () => {
  const userService = useMemo(() => new UsersService(), []);
  const {
    values: { email, type },
    setValues,
    errors,
  } = useFormikContext<TReportForm>();

  const [userFilters, setUserFilters] = useState<UsersAdvancedQueryVariables>({
    page: 1,
    pageSize: 20,
    filters: {
      section: SectionType.Reporting,
    },
    sort: '+name',
  });

  const [usersList, setUsersList] = useState<UserAdvanced[]>([]);

  const { data, isLoading, isValidating } = useSWR(
    {
      key: 'getAllUsersReportCreate',
      userFilters,
      isEmailChecked: email.allowEmailReport,
    },
    payload => (payload.isEmailChecked ? userService.getAllUsers(payload.userFilters, { silent: true }) : undefined),
    {
      onSuccess: res => {
        const userList = (res?.data?.usersAdvanced?.content as UserAdvanced[]) || [];
        setUsersList(prev => (userFilters.page === 1 ? userList : unionBy(prev, userList, 'id')));
      },
    },
  );

  const columns = getReportRecipientsColumns();

  return (
    <div
      className={styles.container}
      data-borderless={[ReportType.CreditCardTransaction, ReportType.CreditCardWallet].includes(type)}
    >
      <CarterCheckbox
        id="allow-email-report"
        label="Email this Report to specific recipients"
        checked={email.allowEmailReport}
        onChange={() => {
          setValues(prev => ({
            ...prev,
            email: {
              allowEmailReport: !email.allowEmailReport,
              recipientIds: [],
              recipientEmails: [],
              recipients: [],
            },
          }));
        }}
      />
      {email.allowEmailReport && (
        <TabularAutocomplete
          inputProps={{
            placeholder: 'Search Recipients',
          }}
          enableRowSelection
          columns={columns}
          options={usersList}
          loading={isLoading || isValidating}
          selectedOptions={email.recipients}
          onSelectionChange={selected => {
            setValues(prev => ({
              ...prev,
              email: {
                ...prev.email,
                recipients: selected,
                recipientIds: selected.map(item => item.id),
                recipientEmails: selected.map(item => item.email),
              },
            }));
          }}
          hasNextPage={Number(data?.data.usersAdvanced.totalCount) > Number(usersList.length)}
          handleSearch={search => {
            setUserFilters(prev => ({
              ...prev,
              page: 1,
              filters: {
                ...prev.filters,
                search,
              },
            }));
          }}
          onScroll={() => {
            setUserFilters(prev => ({
              ...prev,
              page: Number(prev.page) + 1,
            }));
          }}
        />
      )}
      {!!errors.email?.recipients && (
        <Typography color={carterColors['red-700']}>{errors.email?.recipients}</Typography>
      )}
    </div>
  );
};

export default ReportRecipientsForm;
