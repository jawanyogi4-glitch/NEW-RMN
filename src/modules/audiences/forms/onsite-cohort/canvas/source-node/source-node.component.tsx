import { memo, useCallback, useState } from 'react';
import { useReactFlow } from 'reactflow';
import Image from 'next/image';
import { Button, carterColors, MoreMenu, showSnackbar, Tooltip, Typography } from 'carter-dsl';
import { ExternalIcon, PlusIcon, Sync } from '@/lib/icons';
import AddFilterIcon from '@/assets/images/Filter-blue.svg';

import { canvasLimits, linkingTypes, workflowNodeType } from '@/common/constants';
import { FILTERS, SEGMENT, WORKFLOW } from '@/common/display-strings';
import { SourceNodeProps } from '@/models';
import SourceSelect from './source-select.component';

interface CustomObject {
  [key: string]: number; // Define an index signature
}

const SourceNode: React.FC<SourceNodeProps> = ({
  id,
  allSourceConnections,
  sourceTableOptions,
  sourceNodeData,
  syncDataBtnClicked,
  syncDataBtn,
  sourceSyncDataFetched,
  sourceDataCount,
  fetchSampleData,
  workflowEditMode,
  addNode,
}) => {
  const { getNodes } = useReactFlow();
  const mainSource = linkingTypes.Source.filter(source => source.value === sourceNodeData?.source?.connectionCategory);

  const syncData = () => {
    syncDataBtn(workflowNodeType.source);
  };

  const sampleDataDrawer = () => {
    fetchSampleData(workflowNodeType.source);
  };
  const [edgesConnectedToSourceHandle, setEdgesConnectedToSourceHandle] = useState<CustomObject>({});

  const addDynamicNodeHandler = (nodeId: string, nodeType: string) => {
    if (nodeType === workflowNodeType.filter) {
      if (edgesConnectedToSourceHandle[nodeId] < canvasLimits.SOURCE_NODE_CONNECTION_LIMIT) {
        addNode(id, workflowNodeType.filter, getNodes());
      } else {
        showSnackbar({ message: SEGMENT.SOURCE_NODE_CONNECTION_LIMIT, type: 'error' });
      }
    }
  };
  const totalConnections = useCallback((connectedEdges: number, nodeId: string) => {
    setEdgesConnectedToSourceHandle(prevState => ({
      ...prevState,
      [nodeId]: connectedEdges,
    }));
  }, []);

  return (
    <div className="source-node-container">
      <div className="custom-node__header">
        {mainSource.length > 0 ? (
          <div className="header-content">
            <Image src={mainSource[0].icon} alt="source Logo" height={20} width={19} />
            <Typography variant="body-medium" className="header-title">
              {mainSource[0].name} {WORKFLOW.NODES.SOURCE_NODE.MAIN_SOURCE}
            </Typography>
          </div>
        ) : (
          <Typography variant="body-medium" className="header-title">
            {WORKFLOW.NODES.SOURCE_NODE.TITLE}
          </Typography>
        )}
      </div>
      <div className="custom-node__body">
        <SourceSelect
          key="sourceSelector"
          nodeId={id}
          handleId="sourceHandle"
          sourceNodeData={sourceNodeData}
          allSourceConnections={allSourceConnections}
          sourceTableOptions={sourceTableOptions}
          totalConnections={totalConnections}
        />
      </div>
      <div className="syncData-container">
        {!sourceSyncDataFetched ? (
          <Tooltip title="Sync source">
            <Button
              type="button"
              variant="tertiary"
              size="small"
              className="sync-data-button nopan nodrag"
              onClick={syncData}
              startIcon={<Sync height={16} width={16} className={`sync-icon ${syncDataBtnClicked ? 'rotate' : ''}`} />}
            >
              {FILTERS.CUSTOM_FILTER.SYNC_DATA}
            </Button>
          </Tooltip>
        ) : (
          <div className="data-points-text">
            <Typography variant="label-small" color={carterColors['brand-600']}>
              {sourceDataCount} | 100% {FILTERS.CUSTOM_FILTER.DATA_POINTS}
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
      <div className="node-menu-container">
        {workflowEditMode && (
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
                startIcon={<PlusIcon height={14} width={14} />}
              />
            }
          />
        )}
      </div>
    </div>
  );
};

export default memo(SourceNode);
