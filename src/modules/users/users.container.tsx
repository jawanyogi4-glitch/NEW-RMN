import React, { useMemo } from 'react';
import { useRouter } from 'next/router';
import { PageHeader, Button, defineTabs, Tabs } from 'carter-dsl';
import { UserType } from 'types';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { PlusIcon } from '@/lib/icons';
import useUser from '@/contexts/user-data/user-data.hook';
import { NextPageWithLayout } from '@/types/common';
import useTabChangeHelper from '@/common/hooks/tab-change.hook';
import ROUTES from '@/common/routes';
import { toTitleCase } from '@/common/helpers';
import styles from './users.module.scss';
import UserList from './tabs/user-list/user-list.component';

const Users: NextPageWithLayout = () => {
  const router = useRouter();
  const { permission, isLoading, isPublisher } = useUser();
  const { currentTab, handleTabChange } = useTabChangeHelper({
    defaultTab: isPublisher ? UserType.Publisher : UserType.Advertiser,
  });

  const userTabs = useMemo(
    () =>
      defineTabs([
        {
          label: toTitleCase(UserType.Publisher),
          value: UserType.Publisher,
          content: UserList,
          contentProps: { userType: UserType.Publisher },
          visible: isPublisher,
        },
        {
          label: toTitleCase(UserType.Advertiser),
          value: UserType.Advertiser,
          testId: 'user-advertiser-tab',
          content: UserList,
          contentProps: { userType: UserType.Advertiser },
        },
      ]),
    [isPublisher],
  );

  const hasFullAccess = permission?.USER_MANAGEMENT.fullAccess;

  return (
    <div className={styles.container}>
      <PageHeader
        title={'User Management'}
        sticky
        description={
          isPublisher
            ? 'View, invite, and manage users across your publisher and advertiser accounts.'
            : 'View, invite, and manage users across your advertiser accounts.'
        }
        actions={
          hasFullAccess ? (
            <Button
              variant="primary"
              size="small"
              data-testid="user-create-button"
              startIcon={<PlusIcon />}
              onClick={() => {
                router.push({
                  pathname: ROUTES.USERS.ADD,
                  query: {
                    pageType: currentTab === UserType.Advertiser ? UserType.Advertiser : UserType.Publisher,
                  },
                });
              }}
            >
              New User
            </Button>
          ) : null
        }
      />

      {!isLoading && (
        <Tabs
          tabs={userTabs}
          defaultTab={isPublisher ? UserType.Publisher : UserType.Advertiser}
          activeTab={currentTab}
          onTabChange={handleTabChange}
        />
      )}
    </div>
  );
};

Users.getLayout = page => {
  return <InternalLayout head={{ title: 'User Management' }}>{page}</InternalLayout>;
};

export default Users;
