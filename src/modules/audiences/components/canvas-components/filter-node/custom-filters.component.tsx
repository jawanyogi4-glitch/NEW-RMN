import React, { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { Node, useReactFlow } from 'reactflow';
import { useTheme } from '@/contexts/theme/useTheme.hook';
import { Menu, MenuItem } from '@/lib/material-ui';
import useAlert from '@/contexts/alert/alert.hook';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import Button from '@/components/button/button.component';

import { ExternalIcon, PlusIcon as PlusOutlined, Sync, Trash2Icon, AlertCircleIcon } from '@/lib/icons';

import useDialog from '@/contexts/dialog/dialog.hook';
import AddFilterIcon from '@/assets/images/Filter-blue.svg';

import {
  allComparableOperatorOptions,
  workflowNodeType,
  unsupportedFieldsByConnections,
  customNodeTypes,
} from '@/common/constants';
import { CONFIRM_MODAL, FILTERS, SEGMENT } from '@/common/display-strings';
import { returnNodeLevelLimit } from '@/common/canvas.helpers';
import { useDeleteNodeAndConnected } from '@/common/canvas.hooks';
import { colors } from '@/lib/material-ui/theme';
import { Conditions, FilterNodeIF, FilterNodeProps, FiltersData, SourceNodeIF } from '@/models';
import FilterSelect from './filter-select.component';

const CustomFilters = ({
  id,
  data,
  selectedSourceTable,
  filterTypeOptions,
  schemaLoading,
  filtersData,
  updateFiltersData,
  nodeDeleted,
  syncDataBtn,
  fetchSampleData,
  canvasFor,
  addNode,
}: FilterNodeProps) => {
  const { themeColorPrimaryDefault } = useTheme();
  const initialFiltersData = {
    FILTER: {
      branchName: '',
      persistData: false,
      level: null,
      conditions: [
        {
          index: 0,
          filters: [
            {
              index: 0,
              operator: null,
              columnName: '',
              condition: '',
              inputValue: '',
              columnType: 'TEXT',
              availableOperator: allComparableOperatorOptions,
            },
          ],
          operator: null,
        },
      ],
      syncDataFetched: false,
      removedEdgeNodesReset: false,
    },
  };
  const { showDialog } = useDialog();
  const { showAlert } = useAlert();
  const { setNodes, getNodes, getEdges, setEdges, getNode } = useReactFlow();
  const syncDataFetched = getNode(id)?.data?.syncDataFetched || false;
  const nodeName = getNode(id)?.data?.nodeName || '';
  const removedEdgeNodesReset = getNode(id)?.data?.removedEdgeNodesReset || false;
  const disableColumnSelect = getNode(id)?.data?.disableColumnSelect || false;
  const syncFilterDataBtnClicked = getNode(id)?.data?.syncFilterDataBtnClicked || false;
  const filterDataCount = getNode(id)?.data?.filterDataCount || { count: 0, percent: 0 };
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const [dropdownOpen, setDropdownOpen] = useState<boolean>(false);
  //  Display modal
  const [allFiltersData, setAllFiltersData] = useState<FiltersData>(filtersData);
  const [edgesConnectedSrcHandle, setEdgesConnectedSrcHandle] = useState<{ [key: string]: number }>({});
  // react flow node deletion Function
  const { deleteConnectedNodesAndEdges } = useDeleteNodeAndConnected();

  const [isSyncAllowed, setIsSyncAllowed] = useState<boolean>(true);

  useEffect(() => {
    setAllFiltersData(
      getNodes()
        .filter((node: Node<SourceNodeIF | FilterNodeIF>) => node.type === customNodeTypes.customFilter)
        .reduce((prevValue: FiltersData, nodeData: Node<FilterNodeIF>) => {
          return {
            ...prevValue,
            [nodeData.id]: nodeData.data,
          };
        }, {} as FiltersData),
    );
  }, [removedEdgeNodesReset]);

  useEffect(() => {
    setIsSyncAllowed(validateSync(allFiltersData, id));
  }, [id, allFiltersData]);

  const validateSync = (paramData: FiltersData, filterId: string): boolean => {
    const conditions = paramData[filterId]?.conditions || [];

    if (conditions.length === 0) {
      return false;
    }

    return conditions.every(cond =>
      cond.filters.every(
        filter => filter.columnName && (filter.condition?.valueOf || filter.condition) && filter.inputValue,
      ),
    );
  };

  const DeleteNode = useCallback(
    (nodeId: string) => {
      // const { nodes, edges, setNodes, setEdges } = store.getState();

      const { nodesToDelete, edgesToDelete } = deleteConnectedNodesAndEdges(nodeId, getEdges());
      setNodes(getNodes().filter(node => !nodesToDelete.includes(node.id)));
      setEdges(getEdges().filter(edge => !edgesToDelete.includes(edge.id)));

      nodesToDelete.forEach(ndsId => nodeDeleted(workflowNodeType.filter, ndsId));
    },
    [setNodes, setEdges, getEdges, getNodes, deleteConnectedNodesAndEdges],
  );

  const getValidFilterColumns = () => {
    // Filtering columns supported for filters
    const sourceType = getNodes().filter(node => node.type === customNodeTypes.customSource)[0].data.source
      .connectionCategory;
    const filteredColumns =
      filterTypeOptions?.filter(
        (columnData: any) =>
          !unsupportedFieldsByConnections[sourceType]?.includes(columnData.value.split('^')[1].toLowerCase()),
      ) || [];

    return filteredColumns;
  };

  const syncFilterData = () => {
    syncDataBtn(workflowNodeType.filter, id);
  };
  const handleCanvasAction = useCallback((buttonId: string) => {
    showDialog({
      title: CONFIRM_MODAL.DELETE_FILTER_TITLE,
      titleProps: {
        icon: <AlertCircleIcon color={colors.red400} />,
      },
      message: CONFIRM_MODAL.DELETE_FILTER_MESSAGE,
      confirmBtnProps: {
        text: 'Yes Delete',
        color: 'error',
      },
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: async () => {
        DeleteNode(buttonId);
      },
      rejectHandler: () => {},
    });
  }, []);

  const addDynamicNodeHandler = (id: string, nodeType: string) => {
    if (nodeType === workflowNodeType.filter) {
      edgesConnectedSrcHandle[id] < returnNodeLevelLimit(getNodes(), id)?.limit
        ? addNode(id, workflowNodeType.filter, getNodes())
        : (() => {
            showAlert(
              SEGMENT.FILTER_LEVEL_CONNECTION_LIMIT(returnNodeLevelLimit(getNodes(), id)?.currentNodeLevel),
              AlertVariant.ERROR,
            );
          })();
    }
  };

  const sampleDataDrawer = () => {
    fetchSampleData(workflowNodeType.filter, id);
  };

  const onUpdateFiltersDataHandler = async (nodeId: string, conditions: Array<Conditions>) => {
    await setNodes(prevData =>
      prevData.map(node =>
        node.id === nodeId
          ? {
              ...node,
              data: {
                ...node.data,
                syncDataFetched: false,
              },
            }
          : node,
      ),
    );
    setAllFiltersData(prevState => {
      const data = {
        ...prevState[nodeId],
        conditions,
      };
      return {
        ...prevState,
        [nodeId]: data,
      };
    });
    updateFiltersData(nodeId, 'conditions', conditions);
  };

  const handleOpenChange = (flag: boolean) => {
    setDropdownOpen(flag);
  };

  const totalConnections = useCallback((connectedEdges: number, nodeId: string) => {
    setEdgesConnectedSrcHandle(prevState => {
      return {
        ...prevState,
        [nodeId]: connectedEdges,
      };
    });
  }, []);
  const nodeMenuItems = [
    {
      label: (
        <span
          className="add-nodes-menu"
          style={{ color: themeColorPrimaryDefault }}
          onClick={() => addDynamicNodeHandler(id, workflowNodeType.filter)}
        >
          <Image className="node-options_icon" alt="addFilter" src={AddFilterIcon} />
          {SEGMENT.SEGMENT_TYPE.FILTER}
        </span>
      ),
      key: '0',
    },
  ];

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
    handleOpenChange(true);
  };

  const handleClose = () => {
    setAnchorEl(null);
    handleOpenChange(false);
  };
  return (
    <div className={`filter-node-container ${dropdownOpen ? 'opened' : ''}`}>
      <div className="custom-node__header">
        <div className="header-content">
          <Image alt="Filter node icon" src={AddFilterIcon} />
          <strong className="header-title">{nodeName}</strong>
        </div>
        <div className="custom-node__header_options">
          <Button
            tooltip="Delete Node"
            className="node-options-btn nodrag nopan"
            IconComponent={() => <Trash2Icon height={20} width={20} className="node-options_icon" color="#12297D" />}
            onClick={() => handleCanvasAction(id)}
          />
        </div>
      </div>
      <div className="custom-node__body filter_custom-node__body">
        <FilterSelect
          key="conditions"
          nodeId={id}
          value={data.conditions}
          handleId={`filterHandle_${id}`}
          selectedSourceTable={selectedSourceTable}
          filterTypeOptions={getValidFilterColumns()}
          schemaLoading={schemaLoading}
          filtersData={allFiltersData[id]?.conditions || initialFiltersData.FILTER.conditions}
          updateFiltersData={onUpdateFiltersDataHandler}
          canvasFor={canvasFor}
          totalConnections={totalConnections}
        />
      </div>
      <div className="syncData-container">
        {!syncDataFetched ? (
          <Button
            title={FILTERS.CUSTOM_FILTER.SYNC_DATA}
            type="button"
            variant="text"
            tooltip="Sync Rule"
            className="sync-data-button"
            color={themeColorPrimaryDefault}
            onClick={syncFilterData}
            disabled={!isSyncAllowed}
            IconComponent={() => (
              <Sync height={20} width={20} className={`sync-icon ${syncFilterDataBtnClicked ? 'rotate' : ''}`} />
            )}
          />
        ) : (
          <div className="data-points-text" style={{ color: themeColorPrimaryDefault }}>
            <span className="data-count">{filterDataCount.count}</span>|{' '}
            <span>
              <span className="data-percentage" style={{ color: themeColorPrimaryDefault }}>
                {filterDataCount?.percent < 1 && filterDataCount?.percent > 0
                  ? FILTERS.LESS_THAN_ONE_TEXT
                  : filterDataCount.percent || 0}
                %
              </span>{' '}
              {FILTERS.CUSTOM_FILTER.DATA_POINTS}
            </span>
            <Button
              type="button"
              variant="text"
              className="sample-data-button nopan nodrag"
              onClick={sampleDataDrawer}
              IconComponent={() => <ExternalIcon height={20} width={20} color="#12297D" />}
            />
          </div>
        )}
      </div>
      {!disableColumnSelect && (
        <div className="node-menu-container">
          <>
            <Button
              variant="primary"
              className="add-node-menu-btn nopan nodrag"
              onClick={handleClick}
              IconComponent={() => <PlusOutlined />}
            />
            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleClose}
              aria-hidden={false}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'left',
              }}
              transformOrigin={{
                vertical: 'top',
                horizontal: 'left',
              }}
              className="node-menu-dropdown"
              MenuListProps={{
                className: 'node_menu_dropdown_wrpr',
              }}
            >
              {nodeMenuItems.map((item, index) => (
                <MenuItem key={index} onClick={handleClose}>
                  {item.label}
                </MenuItem>
              ))}
            </Menu>
          </>
        </div>
      )}
    </div>
  );
};

export default CustomFilters;
