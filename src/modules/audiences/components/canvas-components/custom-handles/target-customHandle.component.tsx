import { useEffect, useMemo } from 'react';
import { getConnectedEdges, Handle, useNodeId, useStore } from 'reactflow';

const selector = (s: any) => ({
  nodeInternals: s.nodeInternals,
  edges: s.edges,
});

const TargetCustomHandle = (props: any) => {
  const { nodeInternals, edges } = useStore(selector);
  const nodeId = useNodeId();

  useEffect(() => {
    if (props?.totalconnections) {
      const node = nodeInternals.get(nodeId);
      const connectedEdges = getConnectedEdges([node], edges).filter(edge => edge.source !== nodeId);
      props?.totalconnections(
        connectedEdges.length,
        nodeId,
        connectedEdges.map(edge => edge.source),
      );
    }
  }, [nodeInternals, edges, nodeId]);

  const isHandleConnectable = useMemo(() => {
    if (typeof props.isConnectable === 'function') {
      const node = nodeInternals.get(nodeId);
      const connectedEdges = getConnectedEdges([node], edges).filter(edge => edge.source !== nodeId);

      return props.isConnectable({ node, connectedEdges });
    }

    if (typeof props.isConnectable === 'number') {
      const node = nodeInternals.get(nodeId);
      const connectedEdges = getConnectedEdges([node], edges).filter(edge => edge.source !== nodeId);

      return connectedEdges.length < props.isConnectable;
    }

    return props.isConnectable;
  }, [nodeInternals, edges, nodeId, props.isConnectable, props?.totalConnections]);

  return <Handle {...{ ...props, totalconnections: '' }} isConnectable={isHandleConnectable}></Handle>;
};

export default TargetCustomHandle;
