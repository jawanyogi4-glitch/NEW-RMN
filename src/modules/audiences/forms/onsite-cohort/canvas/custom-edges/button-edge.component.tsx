import React from 'react';
import { BaseEdge, EdgeLabelRenderer, getBezierPath, useReactFlow } from 'reactflow';
import { X } from 'lucide-react';
import { Button, Tooltip } from 'carter-dsl';
import { COMMON } from '@/common/display-strings';
import { CustomEdgeIF } from '@/models';

const ButtonEdge: React.FC<CustomEdgeIF> = ({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  workflowEditMode,
  onEdgeDelete,
}) => {
  const { setEdges, getEdges } = useReactFlow();
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const onEdgeClick = () => {
    setEdges(edges => edges.filter(edge => edge.id !== id));
    const removedEdge = getEdges().filter(edge => edge.id === id);
    onEdgeDelete(removedEdge[0].target);
  };

  return (
    <>
      <BaseEdge path={edgePath} markerEnd={markerEnd} style={style} />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            fontSize: 12,
            // everything inside EdgeLabelRenderer has no pointer events by default
            // if you have an interactive element, set pointer-events: all
            pointerEvents: 'all',
          }}
          className="nodrag nopan"
        >
          {workflowEditMode && (
            <Tooltip title={COMMON.REMOVE_CONNECTION}>
              <Button
                type="button"
                size="xsmall"
                className="edgebutton"
                aria-label={COMMON.REMOVE_CONNECTION}
                onClick={onEdgeClick}
                startIcon={<X size={14} />}
              />
            </Tooltip>
          )}
        </div>
      </EdgeLabelRenderer>
    </>
  );
};

export default ButtonEdge;
