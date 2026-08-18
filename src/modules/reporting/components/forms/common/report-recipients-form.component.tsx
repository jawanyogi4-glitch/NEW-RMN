import { Checkbox } from 'carter-dsl';
import { useFormikContext } from 'formik';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { ReportType, SectionType, UserAdvanced, UsersAdvancedQueryVariables } from 'types';
import unionBy from 'lodash/unionBy';
import UsersService from '@/services/users/users.service';
import { TReportForm } from '@/modules/reporting/helper/report';
import { getReportRecipientsColumns } from '@/modules/reporting/helper/report-list.helper';
import styles from '../../../styles/forms/common/report-recipients-form.module.scss';
import ReportEntitySelect from './report-entity-select.component';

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
      <Checkbox
        id="allow-email-report"
        label="Email this report to specific recipients"
        checked={email.allowEmailReport}
        onCheckedChange={() => {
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
        <ReportEntitySelect<UserAdvanced>
          label="Select Recipients"
          placeholder="Select Recipients"
          data-testid="reporting-recipients-select"
          columns={columns}
          options={usersList}
          selected={email.recipients ?? []}
          loading={isLoading || isValidating}
          hasNextPage={Number(data?.data.usersAdvanced.totalCount) > Number(usersList.length)}
          errorMessage={errors.email?.recipients as string}
          getRowLabel={row => row.name ?? row.email ?? String(row.id)}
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
          onSearch={search => {
            setUserFilters(prev => ({
              ...prev,
              page: 1,
              filters: {
                ...prev.filters,
                search,
              },
            }));
          }}
          onLoadMore={() => {
            setUserFilters(prev => ({
              ...prev,
              page: Number(prev.page) + 1,
            }));
          }}
        />
      )}
    </div>
  );
};

export default ReportRecipientsForm;
