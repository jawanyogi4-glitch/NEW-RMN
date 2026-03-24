import { Edge } from 'reactflow';

// custom hook for deleting nodes in canvas

export const useDeleteNodeAndConnected = () => {
  const deleteConnectedNodesAndEdges = (nodeId: string, edges: Edge[]) => {
    const nodesToDelete = new Set([nodeId]);
    const edgesToDelete = new Set();

    const findConnectedNodes = (currentNodeId: string) => {
      edges.forEach(edge => {
        if (edge.source === currentNodeId && !nodesToDelete.has(edge.target)) {
          nodesToDelete.add(edge.target);
          edgesToDelete.add(edge.id);
          findConnectedNodes(edge.target);
        }
      });
    };

    findConnectedNodes(nodeId);

    return {
      nodesToDelete: Array.from(nodesToDelete),
      edgesToDelete: Array.from(edgesToDelete),
    };
  };

  return { deleteConnectedNodesAndEdges };
};
