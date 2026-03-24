import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import ReactFlow, {
  addEdge,
  Background,
  Controls,
  MarkerType,
  MiniMap,
  useEdgesState,
  useNodesState,
  useReactFlow,
  Node,
  Edge,
  NodeProps,
  XYPosition,
} from 'reactflow';

import { X } from 'lucide-react';
import { useSelector } from 'react-redux';
import { useDeleteNodeAndConnected } from '@/common/canvas.hooks';
import { Box, Drawer, IconButton } from '@/lib/material-ui';
import { setEditStatus } from '@/redux/actions';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import useAlert from '@/contexts/alert/alert.hook';

import {
  nodes as initialNodes,
  allComparableOperatorOptions,
  customNodeTypes,
  nodeAddedViaTypes,
  nodeTypesHandleEnum,
  pageTypes,
  workflowNodeType,
} from '@/common/constants';

import { NOTIFICATION, FETCH_ERROR_MESSAGES, FILTERS, SAMPLE_DATA, SOURCE, SEGMENT } from '@/common/display-strings';

// services imports
import {
  getConnectionNames,
  getSampleData,
  getTableNames,
  getTableSchema,
  syncSegmentFilterData,
  syncSegmentSampleData,
  syncSourceData,
} from '@/services/audience/audience-data-weaver.service';
// import ButtonEdge from '@/modules/audience/components/canvas-components/custom-edges/button-edge.component';
import DataGrid from '@/components/data-grid/data-grid.component';
import { assignLevelToNode, hasUnconnectedNodes, updateLastNodePersistData } from '@/common/canvas.helpers';
import SessionStorageService, { SESSION_STORAGE_KEYS } from '@/services/storage/session-storage.service';

import {
  CanvasBuilderProps,
  FilterNodeIF,
  FiltersData,
  SampleData,
  SourceNodeIF,
  SourceTable,
  SourceTypes,
} from '@/models';
import { IRootState } from '@/redux/reducers';
import ROUTES from '@/common/routes';
import CustomFilters from './filter-node/custom-filters.component';
import SourceNodeComponent from './source-node/source-node.component';
import ButtonEdge from './custom-edges/button-edge.component';

const minimapStyle = {
  height: 120,
  marginBottom: '0px',
};

const defaultViewport = { x: 0, y: 0, zoom: 1 };

const getNodeId = () => `randomnode_${+new Date()}`;

const CanvasBuilder = ({
  workflowData,
  saveWorkflowBtnClicked,
  setSaveWorkflowBtnClicked,
  workflowEditMode,
  canvasFor,
  flowId,
}: CanvasBuilderProps) => {
  const router = useRouter();
  // reference for the current container div
  const drawerContainerRef = useRef(null);
  const { showAlert } = useAlert();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const { deleteConnectedNodesAndEdges } = useDeleteNodeAndConnected();
  const { fitView, setViewport, getEdges, getNodes } = useReactFlow();

  const rfInstance = useReactFlow();
  const { editStatus } = useSelector((state: IRootState) => state.segment);
  const sessionStorageService = useMemo(() => new SessionStorageService(), []);

  const [filterNodeCount, setFilternodeCount] = useState<number>(
    workflowData?.workflowObject?.nodes?.filter((node: Node) => node.type === customNodeTypes.customFilter)?.length ||
      0,
  );

  const [selectedSourceTable, setSelectedSourceTable] = useState<SourceTable | string>(
    workflowData.selectedTable?.value,
  );
  // helper state to recognize which node type show sample data drawer button is clicked
  const [nodeTypeDrawer, setNodeTypeDrawer] = useState<string>(workflowNodeType.source);

  //source node helper states
  const [allSourceConnections, setAllSourceConnections] = useState<Array<SourceTypes> | []>([]);
  const [sourceTableOptions, setSourceTableOptions] = useState<Array<SourceTable> | []>([]);
  const [sourceNodeData, setSourceNodeData] = useState<SourceNodeIF>({
    source: workflowData?.selectedSource,
    sourceTable: workflowData?.selectedTable,
  });

  const [sourceTableColumns, setSourceTableColumns] = useState<Array<SourceTable> | []>([]);

  const [sourcesLoading, setSourcesLoading] = useState<boolean>(false);
  const [tablesLoading, setTablesLoading] = useState<boolean>(false);

  const [syncDataBtnClicked, setSyncDataBtnClicked] = useState<boolean>(false);

  const [sourceSyncDataFetched, setSourceSyncDataFetched] = useState<boolean>(false);

  const [sourceDataCount, setSourceDataCount] = useState<number>(0);

  const [sampleDataLoading, setSampleDataLoading] = useState(false);

  const [sampleData, setSampleData] = useState<SampleData>({
    columns: [],
    dataSource: [],
  });

  const [openSampleDataDrawer, setOpenSampleDataDrawer] = useState<boolean>(false);

  //Filter node helper states

  const [sourceSchemaLoading, setSourceSchemaLoading] = useState<boolean>(false);

  const [filtersData, setFiltersData] = useState<FiltersData>(workflowData.filtersNodeData);
  // Keeping verification status
  const [verificationStatus, setVerificationStatus] = useState<{ [key: string]: boolean }>({});

  const [showEdgeBtn, setShowEdgeBtn] = useState<{ [key: string]: boolean }>({});

  // Setting edit status to false when enter into the page
  useEffect(() => {
    updateEditStatus(false);
  }, []);
  const createNodeName = (nodeType: string) => {
    const nodeNamePrefixes = {
      [customNodeTypes.customFilter]: 'Rule',
    };
    const existingNodeNames = getNodes()
      .filter(node => node.type !== customNodeTypes.customSource)
      .map(node => node.data?.nodeName);
    // New Logic - Check last added node index
    const existingNodeIndexes = existingNodeNames
      .filter(nodeName => nodeName.startsWith(nodeNamePrefixes[nodeType]))
      .map(nodeName => Number(nodeName.split(' ')[1]))
      .sort((a, b) => a - b);

    return `${nodeNamePrefixes[nodeType]} ${
      existingNodeIndexes.length ? existingNodeIndexes[existingNodeIndexes.length - 1] + 1 : 1
    }`;
  };

  const getNewNodeName = (nodeType: string) => {
    const newNodeName = createNodeName(nodeType);
    return newNodeName;
  };

  useEffect(() => {
    if (Object.hasOwn(workflowData, 'workflowObject')) {
      // onRestore(workflowData.workflowObject);
      (async () => {
        const flow = await workflowData.workflowObject;
        // JSON.parse(localStorage.getItem(flowKey));

        if (flow) {
          const { x = 0, y = 0, zoom = 1 } = flow.viewport;
          const fetchedNodes = flow.nodes;

          setNodes(
            fetchedNodes.map(node => {
              return {
                ...node,
                data: {
                  ...node.data,
                  syncDataFetched: false,
                  removedEdgeNodesReset: false,
                  disableColumnSelect: false,
                  syncFilterDataBtnClicked: false,
                },
              };
            }),
          );
          setEdges(flow.edges || []);
          setViewport({ x, y, zoom });
        }
      })();
    } else {
      setNodes(initialNodes);
    }
  }, [workflowData]);

  useEffect(() => {
    (async () => {
      await fetchSourcesData();
    })();
  }, []);
  useEffect(() => {
    if (saveWorkflowBtnClicked) {
      (async () => {
        if (rfInstance) {
          await saveWorkflowDraft();
        }
      })();
    }
  }, [saveWorkflowBtnClicked, setSaveWorkflowBtnClicked]);
  // update edit status
  const updateEditStatus = (status: boolean) => {
    if (editStatus !== status) {
      setEditStatus(status);
    }
  };

  //callback function to set number of filter nodes if one is deleted
  // will use same callback function for destination node deletion
  const nodeDeleted = useCallback((nodeType: string, nodeId: string) => {
    updateEditStatus(true);
    setVerificationStatus(prevState => {
      const state = {
        ...prevState,
      };
      delete state[nodeId];
      return state;
    });
    if (nodeType === workflowNodeType.filter) {
      setFilternodeCount(prevState => prevState - 1);
      setFiltersData(prevState => {
        delete prevState[nodeId];
        return prevState;
      });
    }
    deleteReactFlowJsonEdge(nodeId);
  }, []);
  const saveWorkflowDraft = () => {
    setSaveWorkflowBtnClicked(false);
    // Check for segment
    const reactflowDetails = rfInstance.toObject();
    if (canvasFor === 'segment') {
      // // Check for segments exists
      if (filterNodeCount === 0) {
        showAlert(SEGMENT.NO_SEGMENT_WARNING_MESSAGE, AlertVariant.WARNING);
        return;
      }
      if (hasUnconnectedNodes(nodes, edges)) {
        showAlert(SEGMENT.UNCONNECTEDNODES_MESSAGE, AlertVariant.WARNING);
        return;
      }
      // Check for segment sync status if some data is changed
      if (!Object.values(verificationStatus).every(status => status) && editStatus) {
        showAlert(SEGMENT.SYNC_NODE_MISSING_MESSAGE, AlertVariant.WARNING);
        return;
      }
    }
    const lastNodePersistDataRFObject = updateLastNodePersistData(reactflowDetails);
    let reactflowData = {
      reactflowJson: lastNodePersistDataRFObject,
    };
    let data = reactflowData;
    if ('cohortFormData' in workflowData) {
      data = {
        ...workflowData.cohortFormData,
        reactflowJson: lastNodePersistDataRFObject,
      };
    }
    sessionStorageService.setItem(SESSION_STORAGE_KEYS.AUDIENCE_WORKFLOW_DATA, JSON.stringify(data));
    router.push({
      pathname: `${ROUTES.AUDIENCE.BASE}/segment/${flowId !== 'new' ? `edit/${flowId}` : 'add'}`,
    });
  };

  const fetchSampleData = useCallback(
    async (nodeType: string, nodeId: string) => {
      setSampleData({
        columns: [],
        dataSource: [],
      });
      if (nodeType === workflowNodeType.source) {
        await setNodes(prevData =>
          prevData.map(node => ({
            ...node,
            data: {
              ...node.data,
              syncDataFetched: false,
            },
          })),
        );
      }

      setOpenSampleDataDrawer(true);
      setNodeTypeDrawer(nodeType);

      if (nodeType === workflowNodeType.source) {
        await fetchSampleSourceData(sourceNodeData?.sourceTable?.value);
      }
      if (nodeType === workflowNodeType.filter) {
        await fetchSegmentSampleData(nodeId);
      }
    },
    [sourceNodeData, rfInstance],
  );
  const onSampleDataDrawerClose = useCallback(async () => {
    if (nodeTypeDrawer === workflowNodeType.source) {
      setSampleData({
        columns: [],
        dataSource: [],
      });
    }

    setOpenSampleDataDrawer(false);
  }, [nodeTypeDrawer]);

  const syncDataBtn = useCallback(
    async (type: string, nodeId: string) => {
      const reactflowDetails = JSON.stringify(rfInstance?.toObject());
      if (type === workflowNodeType.source) {
        // call api to sync the source data
        await fetchSourceDataCount(sourceNodeData.sourceTable.value);
      } else if (type === workflowNodeType.filter) {
        await fetchFilterDataCount(reactflowDetails, sourceNodeData.sourceTable.value, nodeId);
      }
    },
    [sourceNodeData, rfInstance],
  );
  const updateFiltersData = useCallback(
    async (nodeId: string, field: string, value: any, onlyNameChange: boolean = false) => {
      updateEditStatus(true);
      if (!onlyNameChange) {
        setVerificationStatus(prevState => ({
          ...prevState,
          [nodeId]: false,
        }));
      }
      setFiltersData(prevState => {
        const state = {
          ...prevState,
          [nodeId]: {
            ...prevState[nodeId],
            [field]: value,
          },
        };
        return state;
      });

      const { nodesToDelete } = deleteConnectedNodesAndEdges(nodeId, getEdges());
      const filterNodesToReset = nodesToDelete.filter(
        (nodeId: string) =>
          getNodes().findIndex((node: Node) => node.id === nodeId && node.type === customNodeTypes.customFilter) > -1,
      );

      await setNodes(prevData => {
        return prevData.map(node => {
          if (filterNodesToReset.includes(node.id)) {
            return {
              ...node,
              data: {
                ...node.data,
                syncDataFetched: false,
              },
            };
          }
          return node;
        });
      });
    },
    [],
  );
  const fetchSourcesData = async () => {
    try {
      setSourcesLoading(true);
      const data = await getConnectionNames(pageTypes.SOURCE);
      setSourceNodeData(prevState => {
        return {
          ...prevState,
          source: {
            connectionCategory: data.detail[0]?.connection_category,
            key: `${data.detail[0]?._id}_${data.detail[0].connection_category}`,
            value: `${data.detail[0]?._id}`,
            label: data.detail[0]?.connection_name,
          },
        };
      });
      const options = data.detail.map((src: any) => ({
        value: `${src?._id}`,
        label: src.connection_name,
      }));
      setAllSourceConnections(options);
      if (data.detail) {
        await fetchTables(data.detail[0]?._id);
      }
    } catch (error) {
      console.error(SOURCE.NAMES.FETCH.ERROR, error);
      showAlert(SOURCE.NAMES.FETCH.ERROR, AlertVariant.ERROR);
    } finally {
      setSourcesLoading(false);
    }
  };
  const fetchSegmentSampleData = async (nodeId: string) => {
    try {
      setSampleDataLoading(true);

      const rfDetails = JSON.stringify(rfInstance?.toObject());

      const data = await syncSegmentSampleData(sourceNodeData.sourceTable.value, rfDetails, nodeId);
      if (data.detail?.data?.length > 0) {
        const tableData = data?.detail?.data;

        if (tableData[0]) {
          // Set columns based on the first data row
          const columns = Object.keys(tableData[0]).map(key => ({
            label: key,
            key: key,
            sort: false,
          }));

          setSampleData({ columns: columns, dataSource: tableData });
        }
      }

      setSampleDataLoading(false);
    } catch (error) {
      showAlert(SAMPLE_DATA.ERROR.FETCH, AlertVariant.ERROR);
      console.error(SAMPLE_DATA.ERROR.FETCH_CONSOLE, error);
    } finally {
      setSampleDataLoading(false); // Set loading to false when data fetching completes
    }
  };
  const fetchTables = async (sourceValue: string) => {
    const sourceId = sourceValue.split('_')[0];
    try {
      setTablesLoading(true);
      const data = await getTableNames(sourceId);
      if (Array.isArray(data.detail)) {
        setSourceNodeData(prevState => {
          return {
            ...prevState,
            sourceTable: { label: data.detail[0].table_name, value: data.detail[0]._id, key: data.detail[0]._id },
          };
        });
        setSelectedSourceTable({
          label: data.detail[0].table_name,
          value: data.detail[0]._id,
          key: data.detail[0]._id,
        });
        const options = data.detail.map((table: any) => ({
          value: table?._id,
          label: table.table_name,
        }));
        setSourceTableOptions(options);
      } else {
        showAlert(NOTIFICATION.NO_TABLES_SELECTED_SOURCE, AlertVariant.ERROR);
        setSourceTableOptions([]);
      }
      if (data.detail.length) {
        await fetchTableColumns(data.detail[0]?._id, 'sourceTable');
      }
    } catch (error) {
      console.error(FETCH_ERROR_MESSAGES.FETCH_TABLE_NAMES, error);
      showAlert(NOTIFICATION.UNABLE_TO_FETCH_TABLES, AlertVariant.ERROR);
    } finally {
      setTablesLoading(false);
    }
  };
  const fetchTableColumns = async (tableId: string, tableType: string) => {
    try {
      if (tableType === 'sourceTable') {
        setSourceSchemaLoading(true);
      }
      const data = await getTableSchema(tableId);

      let columnsData = data.detail.map((column: any) => ({
        value: `${column?.COLUMN}^${column?.TYPE}`,
        label: column?.COLUMN,
      }));
      if (tableType === 'sourceTable') {
        setSourceTableColumns(columnsData);
      }
    } catch (error) {
      console.error(FETCH_ERROR_MESSAGES.FETCH_TABLE_COLUMNS, error);
      showAlert(NOTIFICATION.UNABLE_TO_FETCH_TABLE_COLUMNS, AlertVariant.ERROR);
    } finally {
      if (tableType === 'sourceTable') {
        setSourceSchemaLoading(false);
      }
    }
  };

  const fetchSourceDataCount = async (tableId: string) => {
    try {
      setSyncDataBtnClicked(true);
      await new Promise(resolve => setTimeout(resolve, 1000));
      const response = await syncSourceData(tableId);
      if (response.status === 200) {
        setSourceSyncDataFetched(true);
        setSourceDataCount(response?.data?.detail);
      }
      setSyncDataBtnClicked(false);
    } catch (error) {
      console.error(SOURCE.DATA.FETCH.ERROR, error);
      showAlert(SOURCE.DATA.FETCH.ERROR, AlertVariant.ERROR);
      setSyncDataBtnClicked(false);
    }
  };

  // api call to get sample data sourceNode
  const fetchSampleSourceData = async (tableId: string) => {
    try {
      setSampleDataLoading(true);

      if (tableId) {
        const data = await getSampleData(tableId);
        const tableData = data?.detail[0].data;

        if (tableData) {
          // Set columns based on the first data row
          const columns: any = Object.keys(tableData[0]).map(key => ({
            label: key,
            key: key,
            sort: false,
          }));
          setSampleData({ columns, dataSource: tableData });
        }
      }
    } catch (error) {
      showAlert(SAMPLE_DATA.ERROR.FETCH, AlertVariant.ERROR);
      console.error(SAMPLE_DATA.ERROR.FETCH_CONSOLE, error);
    } finally {
      setSampleDataLoading(false); // Set loading to false when data fetching completes
    }
  };

  const fetchFilterDataCount = async (reactflowDetails: string, sourceTableId: string, nodeId: string) => {
    try {
      setNodes(prevData =>
        prevData.map(node =>
          node.id === nodeId
            ? {
                ...node,
                data: {
                  ...node.data,
                  syncFilterDataBtnClicked: true,
                },
              }
            : node,
        ),
      );
      await new Promise(resolve => setTimeout(resolve, 1000));
      const response = await syncSegmentFilterData(reactflowDetails, sourceTableId, nodeId);
      if (response.status === 200) {
        const filterPercentCount = {
          count: response?.data?.detail?.count,
          percent: response?.data?.detail?.percent,
        };
        setVerificationStatus(prevState => ({
          ...prevState,
          [nodeId]: true,
        }));

        setNodes(prevData =>
          prevData.map(node =>
            node.id === nodeId
              ? {
                  ...node,
                  data: {
                    ...node.data,
                    syncDataFetched: true,
                    filterDataCount: filterPercentCount,
                  },
                }
              : node,
          ),
        );
      }
    } catch (error) {
      console.error('Error fetching Filters Data Count', error);
      showAlert(FILTERS.ERROR.FETCH_COUNT_NOTIFY, AlertVariant.ERROR);
    } finally {
      setNodes(prevData =>
        prevData.map(node =>
          node.id === nodeId
            ? {
                ...node,
                data: {
                  ...node.data,
                  syncFilterDataBtnClicked: false,
                },
              }
            : node,
        ),
      );
    }
  };

  const edgeTypes = useMemo(
    () => ({
      button: (props: any) => (
        <ButtonEdge {...props} workflowEditMode={workflowEditMode} onEdgeDelete={resetEdgeType} />
      ),
    }),
    [workflowEditMode],
  );

  const updateLevelOnEdgeConnection = useCallback(
    async (leveleAssignedNodes: { nodes: Array<Node> }, addedNodeType: string, sourceNodeId: string) => {
      if (addedNodeType === workflowNodeType.filter) {
        leveleAssignedNodes.nodes.forEach((node: Node<FilterNodeIF>) => {
          if (node.type === customNodeTypes.customFilter) {
            setFiltersData(prevState => {
              const state = { ...prevState };
              state[node.id] = node.data;
              return state;
            });
          }
        });
      }

      const { nodesToDelete } = deleteConnectedNodesAndEdges(sourceNodeId, getEdges());
      const forwardNodeIds = nodesToDelete
        .filter(
          (nodeId: string) =>
            getNodes().findIndex((node: Node) => node.id === nodeId && node.type === customNodeTypes.customFilter) > -1,
        )
        .filter(nodeId => nodeId !== sourceNodeId);

      setNodes(
        leveleAssignedNodes.nodes.map(node => {
          if (forwardNodeIds.includes(node.id)) {
            return {
              ...node,
              data: {
                ...node.data,
                syncDataFetched: false,
                removedEdgeNodesReset: !node.data?.removedEdgeNodesReset || false,
                disableColumnSelect: false,
              },
            };
          }
          return node;
        }),
      );
    },
    [setNodes],
  );

  const onConnect = useCallback(
    async (params: any) => {
      setEdges(eds => addEdge(params, eds));
      const sourceLevel = getNodes()?.filter(
        (node: Node<SourceNodeIF> | Node<FilterNodeIF>) => node.id === params.source,
      )[0]?.data?.level;
      const leveleAssignedNodes = await assignLevelToNode(params.source, sourceLevel, {
        ...rfInstance?.toObject(),
        edges: addEdge(params, edges),
      });
      const addedNodeType = nodeTypesHandleEnum[params.targetHandle.split('_')[0]];

      updateLevelOnEdgeConnection(leveleAssignedNodes, addedNodeType, params.source);
      updateEditStatus(true);
    },
    [rfInstance, setEdges, edges, nodes],
  );

  const edgesWithUpdatedTypes = useMemo(
    () =>
      edges.map((edge: Edge) => {
        edge.markerEnd = {
          type: MarkerType.Arrow,
          width: 51,
          height: 15,
          color: `#627AE4`,
        };
        edge.style = {
          strokeWidth: 2.5,
          stroke: `#627AE4`,
        };
        // commenting this in case we need animated edges in future versions
        if (Object.keys(showEdgeBtn).length > 0 && showEdgeBtn[edge.id]) {
          edge.markerEnd = {
            type: MarkerType.ArrowClosed,
            width: 51,
            height: 15,
            color: `#627AE4`,
          };
          edge.animated = false;
          edge.type = 'button';
        } else {
          edge.animated = true;
          edge.type = 'default';
        }

        return edge;
      }),
    [edges, showEdgeBtn],
  );
  // function to add edge automatically
  const addEdgeDynamically = useCallback(
    async (
      sourceId: string,
      targetId: string,
      addedNode: Node<SourceNodeIF> | Node<FilterNodeIF>,
      addedNodeType: string,
    ) => {
      const filterToDestinationEdge = {
        id: getNodeId(),
        source: sourceId,
        target: targetId,
        animated: false,
      };
      setEdges(eds => eds.concat(filterToDestinationEdge));

      const tempReactflowObj = {
        ...rfInstance.toObject(),
        nodes: [...rfInstance.toObject().nodes, addedNode],
        edges: [...rfInstance.toObject().edges, filterToDestinationEdge],
      };

      const sourceNodeLevel = tempReactflowObj.nodes.filter(
        (node: Node<SourceNodeIF> | Node<FilterNodeIF>) => node.id === sourceId,
      )[0]?.data?.level;

      const leveleAssignedNodes = await assignLevelToNode(sourceId, sourceNodeLevel, tempReactflowObj);
      updateLevelOnEdgeConnection(leveleAssignedNodes, addedNodeType, sourceId);
    },
    [setEdges, rfInstance, updateLevelOnEdgeConnection],
  );

  // function to remove Edge from react flow Json
  const deleteReactFlowJsonEdge = useCallback(
    (nodeId: string) => {
      setEdges(eds => eds.filter(edge => edge.source !== nodeId && edge.target !== nodeId));
    },
    [setEdges],
  );

  // callback function to add nodes
  const addNode = (sourceId: string, addNodeType: string, nodes: Array<Node>) => {
    if (addNodeType === workflowNodeType.filter) {
      const sourceNodePos = nodes.filter(nds => nds.id === sourceId)[0].position;
      onAddFilter(sourceId, nodeAddedViaTypes.NODE_MENU, sourceNodePos);
    }
  };

  const onAddFilter = useCallback(
    (sourceId = '', addedVia = nodeAddedViaTypes.CONTROL_PANE, sourcePosition: XYPosition) => {
      const nodeName = getNewNodeName(customNodeTypes.customFilter);
      const newNode = {
        id: getNodeId(),
        type: customNodeTypes.customFilter,
        style: {
          width: 250,
        },
        data: {
          nodeName,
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
          disableColumnSelect: false,
          syncFilterDataBtnClicked: false,
          filterDataCount: { count: 0, percent: 0 },
        },
        position: {
          x: sourcePosition.x + 570,
          y: sourcePosition.y,
        },
      };
      updateEditStatus(true);
      setFiltersData((prevState: FiltersData) => {
        const state = {
          ...prevState,
          [newNode.id]: {
            nodeName,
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
            disableColumnSelect: false,
            syncFilterDataBtnClicked: false,
            filterDataCount: { count: 0, percent: 0 },
          },
        };
        return state;
      });
      setVerificationStatus(prevState => ({
        ...prevState,
        [newNode.id]: false,
      }));
      setNodes(nds => nds.concat(newNode));
      setFilternodeCount(prevState => prevState + 1);

      if (filterNodeCount < 1 && addedVia === nodeAddedViaTypes.CONTROL_PANE) {
        const srcId = nodes.filter(node => node.type === customNodeTypes.customSource)[0].id;
        const targetId = newNode.id;
        addEdgeDynamically(srcId, targetId, newNode, workflowNodeType.filter);
      }
      if (addedVia === nodeAddedViaTypes.NODE_MENU) {
        const targetId = newNode.id;
        addEdgeDynamically(sourceId, targetId, newNode, workflowNodeType.filter);
      }
      // automatically add edge if clicked on filter node
    },
    [setNodes, addEdgeDynamically, nodes, filterNodeCount],
  );
  const onClose = async () => {
    await onSampleDataDrawerClose();
  };
  useEffect(() => {
    if (nodes.length > 1 && filterNodeCount > 1) fitView({ duration: 500 });
  }, [nodes]);

  const onEdgeClick = (event: any, edge: Edge) => {
    setShowEdgeBtn({ [edge.id]: true });
  };
  const resetEdgeType = async (nodeId: string) => {
    if (nodeId.length > 0) {
      const { nodesToDelete } = deleteConnectedNodesAndEdges(nodeId, getEdges());
      const filterNodesToReset = nodesToDelete.filter(
        (nodeId: string) =>
          getNodes().findIndex((node: Node) => node.id === nodeId && node.type === customNodeTypes.customFilter) > -1,
      );
      setVerificationStatus(prevData => {
        const syncVerification = { ...prevData };
        filterNodesToReset.forEach((nodeId: string) => {
          syncVerification[nodeId] = false;
        });
        return syncVerification;
      });
      resetNodes(filterNodesToReset);
    }
    setShowEdgeBtn({});
  };
  const resetNodes = async (nodesToReset: Array<string>) => {
    const resetConditions = [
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
    ];
    await setNodes(nds =>
      nds.map(node => {
        if (nodesToReset.includes(node.id)) {
          return {
            ...node,
            data: {
              ...node.data,
              conditions: resetConditions,
              syncDataFetched: false,
              disableColumnSelect: true,
              removedEdgeNodesReset: !node.data?.removedEdgeNodesReset,
            },
          };
        } else {
          return node;
        }
      }),
    );
    setFiltersData(prevState => {
      const state = { ...prevState };
      nodesToReset.forEach(async nodeId => {
        if (state[nodeId] && state[nodeId].conditions && Array.isArray(state[nodeId].conditions)) {
          state[nodeId].conditions = resetConditions;
        }
      });
      return state;
    });
  };

  const onError = (msgId: string) => {
    if (msgId === '002') {
      return;
    }
  };

  const nodeTypes: any = useMemo(
    () => ({
      customSource: (props: NodeProps) => (
        <SourceNodeComponent
          {...props}
          sourceNodeData={sourceNodeData}
          allSourceConnections={allSourceConnections}
          sourceTableOptions={sourceTableOptions}
          sourcesLoading={sourcesLoading}
          tablesLoading={tablesLoading}
          syncDataBtnClicked={syncDataBtnClicked}
          syncDataBtn={syncDataBtn}
          sourceSyncDataFetched={sourceSyncDataFetched}
          sourceDataCount={sourceDataCount}
          fetchSampleData={fetchSampleData}
          workflowEditMode={workflowEditMode}
          addNode={addNode}
        />
      ),
      customFilters: (props: NodeProps) => (
        <CustomFilters
          {...props}
          selectedSourceTable={selectedSourceTable}
          filterTypeOptions={sourceTableColumns}
          schemaLoading={sourceSchemaLoading}
          filtersData={filtersData}
          updateFiltersData={updateFiltersData}
          nodeDeleted={nodeDeleted}
          fetchSampleData={fetchSampleData}
          syncDataBtn={syncDataBtn}
          canvasFor={canvasFor}
          addNode={addNode}
        />
      ),
    }),
    [
      selectedSourceTable,
      sourceTableColumns,
      sourceDataCount,
      sourceSyncDataFetched,
      syncDataBtnClicked,
      sourceSchemaLoading,
      allSourceConnections,
      sourceNodeData,
      sourcesLoading,
      sourceTableOptions,
      tablesLoading,
    ],
  );
  return (
    <div ref={drawerContainerRef}>
      <div className="segment_canvas_container">
        <ReactFlow
          onPaneClick={() => resetEdgeType('')}
          nodes={nodes}
          onError={onError}
          edges={edgesWithUpdatedTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          deleteKeyCode={null}
          attributionPosition="top-right"
          nodeTypes={nodeTypes}
          defaultViewport={defaultViewport}
          edgesUpdatable={workflowEditMode}
          edgesFocusable={workflowEditMode}
          nodesConnectable={workflowEditMode}
          nodesFocusable={workflowEditMode}
          elementsSelectable={workflowEditMode}
          onEdgeClick={(event, edge) => workflowEditMode && onEdgeClick(event, edge)}
        >
          <MiniMap position="bottom-right" style={minimapStyle} zoomable pannable />
          <Controls className="canvas_controls" position="top-right" showInteractive={false} />
          <Background style={{ background: '#F4FAFF' }} size={3} color="#D9D9D9" variant={'dots' as any} gap={40} />
        </ReactFlow>
        <Drawer
          anchor="bottom"
          open={openSampleDataDrawer}
          onClose={onClose}
          PaperProps={{
            style: { height: 'auto', pointerEvents: 'auto' },
          }}
          hideBackdrop={true}
          disableEnforceFocus={true}
          ModalProps={{
            container: drawerContainerRef.current, // Similar to getContainer={false}
            style: { inset: 'unset' }, // Allow clicks on the background
            keepMounted: true,
          }}
        >
          <Box sx={{ padding: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <div className="sample_drawer_header">Sample Data</div>
              <IconButton onClick={onClose} size="small">
                <X />
              </IconButton>
            </Box>
            <div className="sample-data-table-container">
              {sampleDataLoading ? (
                <div className="sample_data_blank_space" />
              ) : (
                sampleData.columns && (
                  <DataGrid
                    idKey={sampleData.columns[0]?.key}
                    showPerPage={false}
                    columns={sampleData.columns}
                    data={sampleData.dataSource}
                    showCheckbox={false}
                  />
                )
              )}
            </div>
          </Box>
        </Drawer>
      </div>
    </div>
  );
};

export default CanvasBuilder;
