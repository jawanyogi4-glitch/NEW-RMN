import { useEffect } from 'react';
import { Position, useReactFlow, useStoreApi } from 'reactflow';
import { useFormik } from 'formik';
import { canvasLimits } from '@/common/constants';
import { COMMON, WORKFLOW } from '@/common/display-strings';
import { useTheme } from '@/contexts/theme/useTheme.hook';
import { sourceNodeSchema } from '@/common/schemas.yup';
import SelectBase from '@/components/select-base/select-base.component';
import SourceCustomHandle from '../custom-handles/source-customHandle.component';

//UI components to be rendered  inside Node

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
  const { themeColorPrimaryDefault } = useTheme();

  const sourceNodeForm = useFormik({
    initialValues: {
      source: sourceNodeData?.source,
      sourceTable: sourceNodeData?.sourceTable,
    },
    validationSchema: sourceNodeSchema,
    onSubmit: () => {},
  });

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

  // uncomment below code in case for future versions the source is changeable

  // const onSourceChange = (value: any, selectType: string) => {
  //   const newSourceNodeData = {
  //     ...sourceNodeData,
  //     [selectType]: value,
  //   };

  //   const { nodeInternals } = store.getState();
  //   setNodes(
  //     Array.from(nodeInternals.values()).map(node => {
  //       if (node.id === nodeId) {
  //         node.data = {
  //           ...node.data,
  //           [selectType]:
  //             selectType === 'source'
  //               ? {
  //                   ...value,
  //                   connection_category: value.key.split('_')[1],
  //                   value: value.key.split('_')[0],
  //                 }
  //               : value,
  //         };
  //       }

  //       return node;
  //     }),
  //   );
  // };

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
        <div className="node-field-title" style={{ color: themeColorPrimaryDefault }}>
          {COMMON.SOURCE}
        </div>
        <div className="source_node_select">
          <SelectBase
            disabled
            data-testid="dynamicSource"
            name="source"
            className="nodrag custom-node__select_options mb-5 sm-select custom-select-input"
            value={sourceNodeForm.values.source?.value}
            options={allSourceConnections}
            getValueKey="value"
            renderItem={(item: any) => <p>{item.label}</p>}
          />
        </div>
        <div className="node-field-title" style={{ color: themeColorPrimaryDefault, marginTop: '10px' }}>
          {WORKFLOW.NODES.SOURCE_NODE.SOURCE_TABLE}
        </div>
        <div className="source_node_select">
          <SelectBase
            disabled
            name="sourceTable"
            className="nodrag custom-node__select_options sm-select custom-select-input"
            value={sourceNodeForm.values.sourceTable?.value}
            options={sourceTableOptions}
            getValueKey="value"
            renderItem={(item: any) => <p>{item.label}</p>}
          />
        </div>
      </div>
    </form>
  );
};

export default SourceSelect;
