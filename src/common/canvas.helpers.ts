import { Edge, Node, ReactFlowJsonObject } from 'reactflow';
import { canvasLimits, customNodeTypes } from '@/common/constants';
import { FilterNodeIF, SourceNodeIF } from '@/models';

export const assignLevelToNode = async (nodeId: string, level: number | null, reactflow: ReactFlowJsonObject) => {
  try {
    // Create a deep copy of reactflow to ensure updates are correctly reflected
    let updatedReactflow = JSON.parse(JSON.stringify(reactflow));
    // Updating node level
    const updatedNodes = updatedReactflow.nodes.map((node: Node<SourceNodeIF> | Node<FilterNodeIF>) => {
      if (node.id === nodeId) {
        return {
          ...node,
          data: {
            ...node.data,
            level,
          },
        };
      } else {
        return node;
      }
    });

    updatedReactflow.nodes = updatedNodes;

    // Getting it's branches

    const edges = reactflow.edges.filter(edge => edge.source === nodeId);
    const promises = edges.map(async branchNodeData => {
      updatedReactflow = await assignLevelToNode(
        branchNodeData.target,
        level !== null ? level + 1 : null,
        updatedReactflow,
      );
    });

    await Promise.all(promises);
    return updatedReactflow;
  } catch (err) {
    return err;
  }
};
// utility function to check for unconnected nodes in segments/workflows

export function hasUnconnectedNodes(nodes: Node[], edges: Edge[]) {
  // Get all filter and SQL nodes
  const filterAndSQLNodes = nodes.filter(
    (node: Node<SourceNodeIF> | Node<FilterNodeIF>) => node.type === customNodeTypes.customFilter,
  );

  // Check each of these nodes to see if they have an incoming edge
  const unconnectedNodes = filterAndSQLNodes.filter(node => {
    // Check if there's no edge with this node as the target
    return !edges.some(edge => edge.target === node.id);
  });
  // Return true if there are any unconnected filter or SQL nodes, otherwise false
  return unconnectedNodes.length > 0;
}

// utility function to return limit the nodes connection for each level of filters/sql nodes

export const returnNodeLevelLimit = (nodes: Node[], id: string) => {
  const currentNodeLevel = nodes.filter(nds => nds.id === id)[0]?.data?.level;
  let limit = 3;

  switch (currentNodeLevel) {
    case 1:
      limit = canvasLimits.LEVEL_1_FILTER_LIMIT;
      break;
    case 2:
      limit = canvasLimits.LEVEL_2_FILTER_LIMIT;
      break;
    case 3:
      limit = canvasLimits.LEVEL_3_FILTER_LIMIT;
      break;
    default:
      limit = canvasLimits.LEVEL_1_FILTER_LIMIT;
      break;
  }

  return { limit, currentNodeLevel };
};
// helper for getting initial/default reactflowJson object
export const initialReactflowObject = () => {
  const reactflowData = {
    nodes: [
      {
        width: 320,
        height: 287,
        id: '1',
        type: customNodeTypes.customSource,
        position: {
          x: 50,
          y: 300,
        },
        style: {
          width: 250,
        },
        data: {
          level: 0,
          source: {
            connectionCategory: '',
            value: '',
            key: '',
            label: '',
          },
          sourceTable: {
            label: '',
            value: '',
          },
        },
        positionAbsolute: {
          x: 50,
          y: 300,
        },
        selected: false,
        dragging: false,
      },
    ],
    edges: [],
    viewport: {
      x: 0,
      y: 0,
      zoom: 1,
    },
  };

  return reactflowData;
};

// make the last node as persisted helper function
export const updateLastNodePersistData = (flowObject: ReactFlowJsonObject) => {
  // Create a map to track outgoing edges for each node
  const outgoingEdges = new Map();

  // Initialize the map with all node ids
  flowObject.nodes.forEach((node: Node) => {
    outgoingEdges.set(node.id, 0);
  });

  // Populate the map with counts of outgoing edges
  flowObject.edges.forEach((edge: Edge) => {
    outgoingEdges.set(edge.source, (outgoingEdges.get(edge.source) || 0) + 1);
  });

  // Find the last node: node with no outgoing edges
  const lastNode = flowObject.nodes.find((node: Node) => outgoingEdges.get(node.id) === 0);

  // If the last node is of type 'customFilters', set its persistData to true
  if (lastNode && lastNode.type === customNodeTypes.customFilter) {
    lastNode.data.persistData = true;
  }

  // Return the modified flow object
  return flowObject;
};
