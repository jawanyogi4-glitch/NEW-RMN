import useSWR from 'swr';
import { useRouter } from 'next/router';
import { carterColors, DataTable, Typography, ColumnToggle } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import UsersService from '@/services/users/users.service';
import useDataTableVisibilityHelper from '@/common/data-table.helper';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import styles from '../styles/team-composition.module.scss';
import { teamCompositionColumns } from '../helpers/team-column.helper';

type TTeamComposition = {
  userGroupId?: string | null;
  onCloseClick: () => void;
};

const TeamComposition = (props: TTeamComposition) => {
  const { userGroupId, onCloseClick } = props;
  const userService = new UsersService();
  const router = useRouter();
  const userGroup = router.query.userGroup as string;
  const groupId = userGroupId || userGroup;
  const { enableColumnHiding } = useConfigs();
  const { columnVisibility, handleColumnVisibilityChange } = useDataTableVisibilityHelper();
  const columns = teamCompositionColumns();

  const { data, isLoading, isValidating } = useSWR({ key: 'userGroupById', id: groupId }, payload =>
    payload.id ? userService.getUserGroupById({ id: payload.id }, { silent: true }) : undefined,
  );

  const userGroupById = data?.userGroupById;

  return (
    <div className={styles.container}>
      <div className={styles.header_container}>
        <Typography variant="body-large-semibold" color={carterColors['text-900']}>
          Team Composition
        </Typography>
        <CloseIcon data-testid="close-button" onClick={() => onCloseClick()} />
      </div>

      <div className={styles.body_container}>
        <div className={styles.body_header_section}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            {userGroupById?.name}
          </Typography>
          <div className={styles.end_controls}>
            <ColumnToggle
              columns={columns}
              enableColumnHiding={enableColumnHiding}
              columnVisibility={columnVisibility}
              onColumnVisibilityChange={handleColumnVisibilityChange}
            />
          </div>
        </div>
        <DataTable
          columns={columns}
          loading={isLoading || isValidating}
          data={userGroupById?.usersMapping ?? []}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={handleColumnVisibilityChange}
        />
      </div>
    </div>
  );
};

export default TeamComposition;
