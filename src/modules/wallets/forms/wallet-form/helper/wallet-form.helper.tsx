import unionBy from 'lodash/unionBy';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import {
  Advertiser,
  AdvertisersQueryVariables,
  Currency,
  Maybe,
  ParentCompaniesQueryVariables,
  ParentCompany,
  StatusType,
  User,
  UserGroup,
  UserGroupsQueryVariables,
  WalletBalanceInput,
  WalletChannelConfigInput,
  WalletInput,
  WalletPaymentMethod,
  WalletType,
} from 'types';
import { Button, ColumnDef, createColumnHelper, Typography } from 'carter-dsl';
import UsersService from '@/services/users/users.service';
import ParentCompanyService from '@/services/parent-company/parent-company.service';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import { getFileExtension } from '@/common/helpers';
import { showAlert } from '@/redux/actions';
import WalletService from '@/services/wallet/wallet.service';

type IUseGroupListForDropDown = { invokeAPI?: boolean; handleSeeAllClick: (group: UserGroup) => void };
type IParentCompanyForDropDown = { invokeAPI?: boolean };
type IAdvertiserForDropDown = { invokeAPI?: boolean; initialFilters?: AdvertisersQueryVariables };

type ParentCompanyWithId = ParentCompany & { id: string };
type AdvertiserWithId = Advertiser & { id: string };

export type WalletChannelConfigFormInput = {
  channel: string;
  enabled: boolean;
  budget: string;
};

export type WalletFormInput = Omit<
  WalletInput,
  'advertiserId' | 'parentCompanyId' | 'userGroupIdList' | 'parentLevelAdvertiserIds' | 'channelConfig'
> &
  Partial<Omit<WalletBalanceInput, 'amount'>> & {
    isAddFundToWallet?: boolean;
    isScheduled?: boolean;
    advertiserId?: Array<AdvertiserWithId>;
    parentCompanyId?: Array<ParentCompanyWithId>;
    userGroupIdList?: Array<UserGroup>;
    parentLevelAdvertiserIds?: Maybe<AdvertiserWithId[]>;
    downloadUrl?: string;
    amount?: string;
    channelConfig?: WalletChannelConfigFormInput[];
    totalAmount?: number;
    paymentServiceToken?: string;
  };

export const buildWalletChannelConfig = (
  channelConfig?: WalletChannelConfigFormInput[],
): Array<WalletChannelConfigInput> | undefined => {
  if (!channelConfig?.length) {
    return [];
  }

  const payload = channelConfig
    .filter(item => item.enabled && Number(item.budget) > 0)
    .map(item => ({
      channel: item.channel,
      budget: Number(item.budget),
    }));

  return payload.length ? payload : [];
};

const getTeamsColumns = ({ handleSeeAllClick }: { handleSeeAllClick: (group: UserGroup) => void }) => {
  const columnHelper = createColumnHelper<UserGroup>();
  const columns: ColumnDef<UserGroup, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ getValue }) => (
        <Typography length={30} variant="body-medium">
          {getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor('id', {
      header: 'Team ID',
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.accessor('ownerName', {
      header: 'Created By',
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.accessor('size', {
      header: '# of members',
      cell: ({ getValue }) => getValue(),
    }),
    columnHelper.display({
      header: 'Composition',
      cell: info => (
        <Button
          variant="tertiary"
          size="medium"
          type="button"
          onClick={e => {
            e.stopPropagation();
            handleSeeAllClick(info.row.original);
          }}
        >
          See Members
        </Button>
      ),
    }),
  );
  return columns;
};

const getParentAdvertiserColumns = () => {
  const columnHelper = createColumnHelper<ParentCompanyWithId>();
  const columns: ColumnDef<ParentCompanyWithId, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: '',
      cell: ({ getValue }) => (
        <Typography length={30} variant="body-medium">
          {getValue()}
        </Typography>
      ),
    }),
  );
  return columns;
};

const getAdvertiserColumns = () => {
  const columnHelper = createColumnHelper<AdvertiserWithId>();
  const columns: ColumnDef<AdvertiserWithId, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: '',
      cell: ({ getValue }) => (
        <Typography length={30} variant="body-medium">
          {getValue()}
        </Typography>
      ),
    }),
  );
  return columns;
};

export const INITIAL_WALLET_VALUES: Omit<WalletFormInput, 'channel'> = {
  name: '',
  amount: '',
  status: StatusType.Active,
  currency: Currency.Usd,
  type: WalletType.AdvertiserSpecific,
  allowAllUserGroups: true,
  advertiserId: [],
  fileUrl: '',
  ioContractNumber: '',
  parentCompanyId: [],
  parentLevelAdvertiserIds: [],
  paymentMethod: '',
  isAddFundToWallet: false,
  isScheduled: false,
  startDate: undefined,
  endDate: undefined,
  userGroupIdList: [],
  channelConfig: [],
};

export const WALLET_TYPE_OPTIONS = [
  {
    label: 'Open',
    value: WalletType.Open,
  },
  {
    label: 'Advertiser-specific',
    value: WalletType.AdvertiserSpecific,
  },
  {
    label: 'Parent level',
    value: WalletType.ParentLevel,
  },
];

export const WALLET_FUNDING_METHOD_META: Record<
  string,
  {
    label: string;
    description: string;
  }
> = {
  [WalletPaymentMethod.Contract]: {
    label: 'IO / Legal contract',
    description: 'Funds loaded via a signed insertion order',
  },
  [WalletPaymentMethod.CreditCard]: {
    label: 'Credit card',
    description: 'Funds charged to a saved card on file',
  },
};

export const useGroupListForDropDown = (options: IUseGroupListForDropDown) => {
  const { invokeAPI, handleSeeAllClick } = options;
  const userService = useMemo(() => new UsersService(), []);

  const [variables, setVariables] = useState<UserGroupsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const [groupList, setGroupList] = useState<UserGroup[]>([]);
  const {
    isLoading,
    isValidating,
    data: teamList,
  } = useSWR(
    invokeAPI
      ? {
          key: 'user-group-for-wallet',
          variables,
        }
      : null,
    payload => userService.getAllTeamsTyped(payload.variables),
    {
      onSuccess: data => {
        const modifiedData = (data?.userGroups?.content as UserGroup[]) || [];
        setGroupList(prev => (variables.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  const hasNextPage = Number(teamList?.userGroups.totalCount) > Number(groupList.length);

  const handleSearch = (search?: string) => {
    setVariables(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const handleScroll = () => {
    if (!isLoading && !isValidating && hasNextPage) {
      setVariables(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  const columns = getTeamsColumns({ handleSeeAllClick });

  return {
    isLoading,
    columns,
    groupList,
    handleSearch,
    handleScroll,
    hasNextPage,
    totalCount: Number(teamList?.userGroups.totalCount),
  };
};

export const useParentCompanyListForDropDown = (options: IParentCompanyForDropDown) => {
  const { invokeAPI } = options;
  const parentCompanyService = useMemo(() => new ParentCompanyService(), []);
  const [list, setList] = useState<Array<ParentCompanyWithId>>([]);
  const [variables, setVariables] = useState<ParentCompaniesQueryVariables>({
    page: 1,
    pageSize: 20,
    filters: {},
    sort: '+name',
  });

  const columns = getParentAdvertiserColumns();

  const { data, isLoading, isValidating } = useSWR(
    invokeAPI
      ? {
          key: 'parent-company-list-for-wallet-form',
          setList,
          variables,
        }
      : null,
    payload => parentCompanyService.getParentCompanies(payload.variables, { silent: true }),
    {
      onSuccess: res => {
        const content = (res?.data?.parentCompanies?.content ?? []) as Array<ParentCompanyWithId>;
        setList(prev => (variables.page === 1 ? content : unionBy(prev, content, 'id')));
      },
    },
  );

  const totalRecords = Number(data?.data?.parentCompanies?.totalCount);
  const hasNextPage = totalRecords > Number(list.length);

  const handleSearch = (name?: string) => {
    setVariables(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        name,
      },
    }));
  };

  const handleScroll = () => {
    if (hasNextPage && !isLoading && !isValidating) {
      setVariables(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  return {
    list,
    columns,
    isLoading: isLoading || isValidating,
    hasNextPage,
    totalCount: totalRecords || list.length,
    handleSearch,
    handleScroll,
  };
};

export const useAdvertiserListForDropdown = (options: IAdvertiserForDropDown) => {
  const {
    invokeAPI,
    initialFilters = {
      page: 1,
      pageSize: 20,
      filters: {},
      sort: '+name',
    },
  } = options;
  const advertiserService = useMemo(() => new AdvertiserService(), []);

  const [variables, setVariables] = useState<AdvertisersQueryVariables>(initialFilters);
  const columns = getAdvertiserColumns();

  const [list, setList] = useState<Array<AdvertiserWithId>>([]);

  const { data, isLoading, isValidating } = useSWR(
    invokeAPI
      ? {
          key: 'advertiser-list-for-drop-down',
          variables,
          setList,
        }
      : null,
    payload => advertiserService.getAllAdvertisers(payload.variables, { silent: true }),
    {
      onSuccess: response => {
        const content = (response?.data?.advertisers?.content ?? []) as Array<AdvertiserWithId>;
        setList(prev => (variables?.page === 1 ? content : unionBy(prev, content, 'id')));
      },
    },
  );

  const hasNextPage = Number(data?.data?.advertisers?.totalCount) > Number(list.length);
  const totalCount = Number(data?.data?.advertisers?.totalCount) || list.length;

  const handleSearch = (name?: string) => {
    setVariables(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        name,
      },
    }));
  };

  const handleScroll = () => {
    if (hasNextPage && !isLoading && !isValidating) {
      setVariables(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  return {
    list,
    columns,
    isLoading: isLoading || isValidating,
    hasNextPage,
    totalCount,
    handleSearch,
    handleScroll,
    handleFilters: setVariables,
  };
};

export const getAdvertiserInitialFiltersForWalletForm = (user?: User): AdvertisersQueryVariables => {
  return {
    page: 1,
    pageSize: 15,
    filters: {
      userId: !user?.allowAllAdvertisers ? user?.id : undefined,
      status: StatusType.Active,
      name: '',
    },
    sort: '+name',
  };
};

export const useFileHandlerForWallet = () => {
  const walletService = useMemo(() => new WalletService(), []);

  const handleFileSelect = async (files: FileList) => {
    if (files) {
      try {
        const selectedFile = files[0] as File;
        const MAX_FILE_SIZE = 30000; // 30MB
        const fileSizeKiloBytes = selectedFile.size / 1024;
        if (!['docx', 'pdf'].includes(getFileExtension(selectedFile.name) as string)) {
          showAlert({ title: 'Please Upload File with either .docx or .pdf extension', variant: 'danger' });
          return;
        }
        if (fileSizeKiloBytes > MAX_FILE_SIZE) {
          showAlert({ title: 'File size should be less than 30 MB', variant: 'danger' });
          return;
        }
        const response = await walletService.uploadLegalContract(selectedFile);
        if (response) {
          return {
            fileUrl: response.signedUrl,
            downloadUrl: response.downloadUrl,
          };
        }
      } catch (error) {
        showAlert({ title: (error as any)?.message, variant: 'danger' });
      }
    }
  };

  const handleFileRemove = async (fileId: string) => {
    try {
      const res = await walletService.deleteUploadedContract({ fileId });
      if (res?.deleteUploadedContract) {
        return true;
      }
      return false;
    } catch (error) {
      showAlert({ title: (error as any)?.message, variant: 'danger' });
      return false;
    }
  };

  return {
    handleFileSelect,
    handleFileRemove,
  };
};
