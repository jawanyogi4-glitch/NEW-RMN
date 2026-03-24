import React from 'react';
import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { Account, Maybe } from 'types';
import { getCookie, setCookie } from 'cookies-next';
import { useRouter } from 'next/router';
import { Popover } from '@/lib/material-ui';
import { CheckIcon, ChevronDownIcon } from '@/lib/icons';
import useUser from '@/contexts/user-data/user-data.hook';
import { toTitleCase } from '@/common/helpers';
import { ACCOUNT_ID_COOKIE } from '@/common/constants';
import ROUTES from '@/common/routes';
import StorageService from '@/services/storage/storage.service';
import { crossTabSyncService, CrossTabEventType } from '@/services/cross-tab-sync/cross-tab-sync.service';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import styles from './user-profile.module.scss';

interface UserProfileProps {
  logout: () => void;
}

const UserProfile: React.FC<UserProfileProps> = ({ logout }) => {
  const [anchorEl, setAnchorEl] = React.useState<HTMLElement | null>(null);
  const { replace, reload, asPath } = useRouter();
  const { user, refetchUser } = useUser();
  const { platformScope } = useAccountFeatures();
  const accountId = getCookie(ACCOUNT_ID_COOKIE) || user?.accountId;
  const firstName = user?.name?.[0] ?? '';
  const allowedAccounts = user?.allowedAccounts ?? [];
  const activeAccount = allowedAccounts.find(item => item?.id === accountId);

  const handleAccountChange = (account: Maybe<Account>) => {
    if (account?.id !== accountId) {
      const storageService = new StorageService();
      storageService.removeStorage('JOB_ID');
      storageService.removeStorage('EXPORT_BULK_JOB_ID');
      setCookie(ACCOUNT_ID_COOKIE, account?.id);

      crossTabSyncService.broadcast(CrossTabEventType.ACCOUNT_SWITCH, {
        accountId: account?.id ?? undefined,
        userId: user?.id,
      });

      setAnchorEl(null);
      if (asPath === ROUTES.DASHBOARD) {
        reload();
      } else {
        refetchUser();
        replace(ROUTES.DASHBOARD);
      }
    }
  };

  return (
    <>
      <button id="user-profile" className={styles.container} onClick={event => setAnchorEl(event.currentTarget)}>
        <div className={styles.account_container}>
          <img className={styles.account_logo} src={activeAccount?.logoUrl ?? ''} alt={activeAccount?.name} />
          <Typography variant="caption-medium" color={carterColors.white}>
            {activeAccount?.name}
          </Typography>
        </div>
        <div className={styles.divider} />
        <div className={styles.user_container}>
          <div className={styles.user_avatar}>
            <Typography variant="caption-semibold" color={carterColors.white}>
              {firstName}
            </Typography>
          </div>
          <ChevronDownIcon color={carterColors.white} />
        </div>
      </button>
      <Popover
        open={!!anchorEl}
        anchorEl={anchorEl}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        TransitionProps={{
          style: { marginTop: '6px' },
        }}
        onClose={() => setAnchorEl(null)}
      >
        <div className={styles.popper_container}>
          <div className={styles.user_profile}>
            <div className={styles.user_avatar}>
              <Typography variant="h3-semibold" color={carterColors['brand-100']}>
                {firstName}
              </Typography>
            </div>
            <div className={styles.user_info}>
              <Typography variant="body-semibold" color={carterColors['text-900']}>
                {user?.name}
              </Typography>
              {platformScope.onsite && (
                <Typography variant="caption-regular" color={carterColors['text-700']}>
                  {toTitleCase(user?.userType ?? '')}
                </Typography>
              )}
            </div>
          </div>
          <div className={styles.allowed_accounts}>
            {allowedAccounts.map(account => (
              <button
                type="button"
                key={account?.id}
                className={styles.account_row}
                onClick={() => handleAccountChange(account)}
              >
                <div className={styles.account_info}>
                  <img className={styles.account_logo} src={account?.logoUrl ?? ''} alt={account?.name} />
                  <Typography variant="body-semibold" color={carterColors['text-800']}>
                    {account?.name}
                  </Typography>
                </div>
                {accountId === account?.id && <CheckIcon color={carterColors['brand-600']} />}
              </button>
            ))}
            <div className={styles.divider} />
            <Button variant="text-only" label="Logout" size="small" onClick={logout} />
          </div>
        </div>
      </Popover>
    </>
  );
};

export default UserProfile;
