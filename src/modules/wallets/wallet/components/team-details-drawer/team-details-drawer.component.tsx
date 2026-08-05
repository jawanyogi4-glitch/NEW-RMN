import { Table } from 'carter-dsl';
import { useMemo } from 'react';
import useSWR from 'swr';
import UsersService from '@/services/users/users.service';
import { getTeamDetailsColumns } from '../../helper/teams.helper';

interface TeamDetailsDrawerProps {
  groupId: string;
}

const TeamDetailsDrawer: React.FC<TeamDetailsDrawerProps> = ({ groupId }) => {
  const userService = useMemo(() => new UsersService(), []);

  const { data, isLoading, isValidating } = useSWR({ key: 'userGroupById', id: groupId }, payload =>
    payload.id ? userService.getUserGroupById({ id: payload.id }, { silent: true }) : undefined,
  );

  const userGroupById = data?.userGroupById;

  const columns = getTeamDetailsColumns();

  return <Table loading={isLoading || isValidating} columns={columns} data={userGroupById?.usersMapping ?? []} />;
};

export default TeamDetailsDrawer;
