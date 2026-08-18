import { useEffect, useMemo } from 'react';
import { Position, useReactFlow, useStoreApi } from 'reactflow';
import { useFormik } from 'formik';
import { Select, SelectOption } from 'carter-dsl';
import { canvasLimits } from '@/common/constants';
import { COMMON, WORKFLOW } from '@/common/display-strings';
import { sourceNodeSchema } from '@/common/schemas/onsite-cohort-schema.yup';
import { SourceTable, SourceTypes } from '@/models';
import SourceCustomHandle from '../custom-handles/source-customHandle.component';

//UI components to be rendered  inside Node

const toSelectOptions = (options: Array<SourceTypes | SourceTable> = []): SelectOption[] =>
  options.map(option => ({ value: option.value, label: option.label }));

const SourceSelect = ({
  handleId,
  nodeId,
  allSourceConnections,
  sourceTableOptions,
  sourceNodeData,
  totalConnections,
}: any) => {
  const { setNodes } = useReactFlow();
  const store = useStoreApi();

  const sourceNodeForm = useFormik({
    initialValues: {
      source: sourceNodeData?.source,
      sourceTable: sourceNodeData?.sourceTable,
    },
    validationSchema: sourceNodeSchema,
    onSubmit: () => {},
  });

  const sourceOptions = useMemo(() => toSelectOptions(allSourceConnections), [allSourceConnections]);
  const tableOptions = useMemo(() => toSelectOptions(sourceTableOptions), [sourceTableOptions]);

  useEffect(() => {
    if (sourceNodeData) {
      sourceNodeForm.setFieldValue('source', sourceNodeData?.source);
      sourceNodeForm.setFieldValue('sourceTable', sourceNodeData?.sourceTable);

      const { nodeInternals } = store.getState();
      setNodes(
        Array.from(nodeInternals.values()).map(node => {
          if (node.id === nodeId) {
            node.data = {
              ...node.data,
              source: {
                ...sourceNodeForm.values.source,
                value: sourceNodeForm.values.source?.value,
                connectionCategory: sourceNodeForm.values.source?.key.split('_')[1],
              },
              sourceTable: sourceNodeForm.values.sourceTable,
            };
          }

          return node;
        }),
      );
    }
  }, []);

  return (
    <form>
      <div className="custom-node__ui-container">
        <SourceCustomHandle
          type="source"
          position={Position.Right}
          id={handleId}
          isConnectable={canvasLimits.SOURCE_NODE_CONNECTION_LIMIT}
          totalconnections={totalConnections}
        />
        <div className="source_node_select">
          <Select
            type="single"
            readOnly
            disabled
            data-testid="dynamicSource"
            className="nodrag"
            label={{ label: COMMON.SOURCE }}
            value={sourceNodeForm.values.source?.value}
            list={{ options: sourceOptions }}
          />
        </div>
        <div className="source_node_select">
          <Select
            type="single"
            readOnly
            disabled
            data-testid="dynamicSourceTable"
            className="nodrag"
            label={{ label: WORKFLOW.NODES.SOURCE_NODE.SOURCE_TABLE }}
            value={sourceNodeForm.values.sourceTable?.value}
            list={{ options: tableOptions }}
          />
        </div>
      </div>
    </form>
  );
};

export default SourceSelect;
