import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { Node, useReactFlow } from 'reactflow';
import { Button, carterColors, MoreMenu, showSnackbar, Tooltip, Typography } from 'carter-dsl';

import { ExternalIcon, PlusIcon as PlusOutlined, Sync, Trash2Icon } from '@/lib/icons';

import { showCarterDialog } from '@/redux/actions';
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
  addNode,
}: FilterNodeProps) => {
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
  const { setNodes, getNodes, getEdges, setEdges, getNode } = useReactFlow();
  const syncDataFetched = getNode(id)?.data?.syncDataFetched || false;
  const nodeName = getNode(id)?.data?.nodeName || '';
  const removedEdgeNodesReset = getNode(id)?.data?.removedEdgeNodesReset || false;
  const disableColumnSelect = getNode(id)?.data?.disableColumnSelect || false;
  const syncFilterDataBtnClicked = getNode(id)?.data?.syncFilterDataBtnClicked || false;
  const filterDataCount = getNode(id)?.data?.filterDataCount || { count: 0, percent: 0 };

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
    showCarterDialog({
      title: CONFIRM_MODAL.DELETE_FILTER_TITLE,
      content: CONFIRM_MODAL.DELETE_FILTER_MESSAGE,
      variant: 'error',
      testId: 'delete-filter-node-dialog',
      actions: [
        { id: 'cancel', children: 'Cancel', variant: 'secondary' },
        {
          id: 'confirm',
          children: 'Yes, Delete',
          variant: 'primary',
          color: 'negative',
          onClick: () => DeleteNode(buttonId),
        },
      ],
    });
  }, []);

  const addDynamicNodeHandler = (nodeId: string, nodeType: string) => {
    if (nodeType === workflowNodeType.filter) {
      if (edgesConnectedSrcHandle[nodeId] < returnNodeLevelLimit(getNodes(), nodeId)?.limit) {
        addNode(nodeId, workflowNodeType.filter, getNodes());
      } else {
        showSnackbar({
          message: SEGMENT.FILTER_LEVEL_CONNECTION_LIMIT(returnNodeLevelLimit(getNodes(), nodeId)?.currentNodeLevel),
          type: 'error',
        });
      }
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

  const totalConnections = useCallback((connectedEdges: number, nodeId: string) => {
    setEdgesConnectedSrcHandle(prevState => {
      return {
        ...prevState,
        [nodeId]: connectedEdges,
      };
    });
  }, []);

  return (
    <div className="filter-node-container">
      <div className="custom-node__header">
        <div className="header-content">
          <Image alt="Filter node icon" src={AddFilterIcon} />
          <Typography variant="body-medium" className="header-title">
            {nodeName}
          </Typography>
        </div>
        <div className="custom-node__header_options">
          <Tooltip title="Delete node">
            <Button
              type="button"
              variant="tertiary"
              size="xsmall"
              aria-label="Delete node"
              className="node-options-btn nodrag nopan"
              startIcon={<Trash2Icon height={16} width={16} color={carterColors['brand-600']} />}
              onClick={() => handleCanvasAction(id)}
            />
          </Tooltip>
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
          totalConnections={totalConnections}
        />
      </div>
      <div className="syncData-container">
        {!syncDataFetched ? (
          <Tooltip title="Sync rule">
            <Button
              type="button"
              variant="tertiary"
              size="small"
              className="sync-data-button nopan nodrag"
              onClick={syncFilterData}
              disabled={!isSyncAllowed}
              startIcon={
                <Sync height={16} width={16} className={`sync-icon ${syncFilterDataBtnClicked ? 'rotate' : ''}`} />
              }
            >
              {FILTERS.CUSTOM_FILTER.SYNC_DATA}
            </Button>
          </Tooltip>
        ) : (
          <div className="data-points-text">
            <Typography variant="label-small" color={carterColors['brand-600']}>
              {filterDataCount.count} |{' '}
              {filterDataCount?.percent < 1 && filterDataCount?.percent > 0
                ? FILTERS.LESS_THAN_ONE_TEXT
                : filterDataCount.percent || 0}
              % {FILTERS.CUSTOM_FILTER.DATA_POINTS}
            </Typography>
            <Tooltip title="Show sample data">
              <Button
                type="button"
                variant="tertiary"
                size="xsmall"
                aria-label="Show sample data"
                className="sample-data-button nopan nodrag"
                onClick={sampleDataDrawer}
                startIcon={<ExternalIcon height={16} width={16} color={carterColors['brand-600']} />}
              />
            </Tooltip>
          </div>
        )}
      </div>
      {!disableColumnSelect && (
        <div className="node-menu-container">
          <MoreMenu
            side="right"
            items={[
              {
                id: 'add-filter',
                label: SEGMENT.SEGMENT_TYPE.FILTER,
                icon: <Image className="node-options_icon" alt="addFilter" src={AddFilterIcon} />,
                onClick: () => addDynamicNodeHandler(id, workflowNodeType.filter),
              },
            ]}
            trigger={
              <Button
                type="button"
                size="xsmall"
                aria-label="Add node"
                className="add-node-menu-btn nopan nodrag"
                startIcon={<PlusOutlined height={14} width={14} />}
              />
            }
          />
        </div>
      )}
    </div>
  );
};

export default CustomFilters;
