import { Button, ButtonGroup, carterColors, CarterDateRangePicker, Chip, Typography } from 'shyftlabs-dsl';
import { useRouter } from 'next/router';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import PageHeader from '@/components/page-header/page-header.component';
import useAccount from '@/contexts/account/account-data.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import SocialDashboardComponent from '@/modules/social-dashboard/component/social-dashboard.component';
import SocialDashboardProvider from '@/modules/social-dashboard/context/social-dashboard.provider';
import { ClickAwayListener, Popper } from '@/lib/material-ui';
import { PlusIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import useAccountFeatures from '@/contexts/account-features/account-features.hook';
import DashboardProvider from '../context/dashboard.provider';
import styles from '../styles/dashboard.module.scss';
import PublisherDashboard from '../components/publisher-dashboard.component';
import AdvertiserDashboard from '../components/advertiser-dashboard.component';
import { DATE_RANGE_ENUM, useDashboardHelper } from '../helper/dashboard-container.helper';

const Dashboard: NextPageWithLayout = () => {
  const router = useRouter();
  const { isPublisher } = useUser();
  const { timeZone } = useAccount();
  const { platformScope } = useAccountFeatures();

  const {
    dashboard,
    anchorHandler,
    dateHandler,
    isMobile,
    isSocialDashboardEnabled,
    isRMNDashboard,
    isOffsiteDashboard,
  } = useDashboardHelper();

  const renderDashboardType = () => {
    if (isRMNDashboard) {
      return isPublisher ? <PublisherDashboard /> : <AdvertiserDashboard />;
    }
    if (isOffsiteDashboard) {
      return (
        <SocialDashboardProvider>
          <SocialDashboardComponent />
        </SocialDashboardProvider>
      );
    }
  };

  return (
    <div className={styles.container}>
      <PageHeader
        data-testid="dashboard-header"
        title={
          <div className={styles.header_container}>
            {isSocialDashboardEnabled && platformScope.both ? (
              <ButtonGroup
                key={dashboard.active}
                buttons={dashboard.options}
                initialActive={dashboard.active}
                onClick={dashboard.handleToggle}
              />
            ) : (
              'Dashboard'
            )}
            {!isMobile && (
              <div className={styles.timezone_wrapper}>
                <Typography variant="body-regular" color={carterColors['text-400']}>
                  Timezone:
                </Typography>
                <Chip disabled label={timeZone} className={styles.chip_style} />
              </div>
            )}
          </div>
        }
        ActionComponent={() => {
          if (isMobile) {
            return (
              <Button
                label="Date Filter"
                size="small"
                variant="text-only"
                onClick={({ currentTarget }) => anchorHandler.setElement(currentTarget)}
              />
            );
          }
          return (
            <div className={styles.actions_container}>
              {dateHandler.activeFilterType !== DATE_RANGE_ENUM.CUSTOM ? (
                <Button
                  label="Custom"
                  size="small"
                  variant="text-only"
                  onClick={() => {
                    dateHandler.handleDateChange(DATE_RANGE_ENUM.CUSTOM);
                  }}
                />
              ) : (
                <CarterDateRangePicker {...dateHandler.pickerProps} />
              )}
              <ButtonGroup
                buttons={dateHandler.rangeOptions.desktop}
                initialActive={dateHandler.activeFilterType}
                onClick={dateHandler.handleDateChange}
              />
              {isOffsiteDashboard && (
                <Button
                  onClick={() => router.push({ pathname: ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_CREATE, query: { step: 0 } })}
                  size="small"
                  icon={<PlusIcon />}
                  iconPosition="left"
                  label="New Campaign"
                />
              )}
            </div>
          );
        }}
      />

      <Popper open={!!anchorHandler.element} anchorEl={anchorHandler.element} sx={{ zIndex: 102 }}>
        <ClickAwayListener onClickAway={() => anchorHandler.setElement(null)}>
          <div className={styles.pop_over}>
            <ButtonGroup
              buttons={dateHandler.rangeOptions.mobile}
              initialActive={dateHandler.activeFilterType}
              onClick={dateHandler.handleDateChange}
            />
            <CarterDateRangePicker
              {...dateHandler.pickerProps}
              disabled={dateHandler.activeFilterType !== DATE_RANGE_ENUM.CUSTOM}
            />
            <Button label="Close" size="small" variant="secondary" onClick={() => anchorHandler.setElement(null)} />
          </div>
        </ClickAwayListener>
      </Popper>
      {renderDashboardType()}
    </div>
  );
};

Dashboard.getLayout = page => {
  return (
    <InternalLayout head={{ title: 'Dashboard' }}>
      <DashboardProvider>{page}</DashboardProvider>
    </InternalLayout>
  );
};

export default Dashboard;
