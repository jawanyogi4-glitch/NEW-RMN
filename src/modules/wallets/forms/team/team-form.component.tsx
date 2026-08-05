import { Button, Callout, PageHeader, SectionCard, Select, TextField } from 'carter-dsl';
import { useRouter } from 'next/router';
import { NextPageWithLayout } from '@/types/common';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { PlusIcon, SearchIcon, UserIcon, UsersIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import { getTouchedFieldError } from '@/common/form-helper';
import { useTeamForm } from './helper/team-form.helper';
import styles from './team-form.module.scss';

const TeamForm: NextPageWithLayout = () => {
  const router = useRouter();
  const {
    formik,
    isEditForm,
    pageTitle,
    columns,
    tableData,
    totalCount,
    isLoading,
    createdByValue,
    handleMembersChange,
    handleSearch,
    handleLoadMore,
  } = useTeamForm();

  const { handleChange, handleSubmit, touched, errors, values, isValid, dirty } = formik;
  const nameError = getTouchedFieldError(touched, errors, 'name');
  const membersError = getTouchedFieldError(touched, errors, 'userIdList');

  const breadcrumbs = [
    { label: 'Wallet', href: ROUTES.WALLET.BASE },
    { label: 'Teams', href: ROUTES.WALLET.TEAM },
    { label: pageTitle },
  ];

  return (
    <form className={styles.container} onSubmit={handleSubmit} noValidate>
      <PageHeader
        title={pageTitle}
        breadcrumbs={breadcrumbs}
        onBack={() => router.back()}
        actions={
          <div className={styles.actions_container}>
            <Button type="button" variant="secondary" onClick={router.back}>
              Discard
            </Button>
            <Button type="submit" variant="primary" startIcon={<PlusIcon />} disabled={!isValid || !dirty}>
              {isEditForm ? 'Update Team' : 'Create Team'}
            </Button>
          </div>
        }
      />

      <SectionCard label="Team Details" icon={<UserIcon />}>
        <div className={styles.details_row}>
          <TextField
            name="name"
            id="name"
            value={values.name}
            onChange={handleChange}
            placeholder="Enter name for team"
            label={{ label: 'Team Name', required: true }}
            validationState={nameError ? 'error' : 'none'}
            helperText={nameError}
          />
          <TextField
            name="createdBy"
            id="createdBy"
            disabled
            value={createdByValue}
            label={{ label: 'Created by', required: true }}
          />
        </div>
      </SectionCard>

      <SectionCard label="Team Members" icon={<UsersIcon />}>
        <Select
          type="table"
          label={{ label: 'Add Team Members', required: true }}
          placeholder="Search Team Members"
          leadingIcon={<SearchIcon size={16} />}
          value={values.userIdList.map(item => String(item.id))}
          onValueChange={handleMembersChange}
          knownData={values.userIdList}
          validationState={membersError ? 'error' : 'none'}
          helperText={membersError}
          table={{
            columns,
            data: tableData,
            getRowId: row => String(row.id),
            getRowLabel: row => row.name ?? String(row.id),
            totalCount: totalCount || tableData.length,
            loading: isLoading,
            enableRowSelection: true,
            onSearch: handleSearch,
            onLoadMore: handleLoadMore,
          }}
        />
        {isEditForm && (
          <Callout
            title=""
            description="Adding or removing users access won't affect current running ad items, and will only impact new ad items"
          />
        )}
      </SectionCard>
    </form>
  );
};

TeamForm.getLayout = page => {
  return <InternalLayout head={{ title: 'Team Management' }}>{page}</InternalLayout>;
};

export default TeamForm;
