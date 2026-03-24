import { memo, useCallback, useState } from 'react';
import { useReactFlow } from 'reactflow';
import Image from 'next/image';
import { Menu, MenuItem } from '@/lib/material-ui';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import useAlert from '@/contexts/alert/alert.hook';
import Button from '@/components/button/button.component';
import { ExternalIcon, PlusIcon, Sync } from '@/lib/icons';
import AddFilterIcon from '@/assets/images/Filter-blue.svg';

import { useTheme } from '@/contexts/theme/useTheme.hook';
import { canvasLimits, linkingTypes, workflowNodeType } from '@/common/constants';
import { FILTERS, SEGMENT, WORKFLOW } from '@/common/display-strings';
import { SourceNodeProps } from '@/models';
import SourceSelect from './source-select.component';

interface CustomObject {
  [key: string]: number; // Define an index signature
}

const SourceNode: React.FC<SourceNodeProps> = ({
  id,
  data,
  allSourceConnections,
  sourceTableOptions,
  sourceNodeData,
  sourcesLoading,
  tablesLoading,
  syncDataBtnClicked,
  syncDataBtn,
  sourceSyncDataFetched,
  sourceDataCount,
  fetchSampleData,
  workflowEditMode,
  addNode,
}) => {
  const { showAlert } = useAlert();
  const { getNodes } = useReactFlow();
  const { themeColorPrimaryDefault } = useTheme();
  const mainSource = linkingTypes.Source.filter(source => source.value === sourceNodeData?.source?.connectionCategory);

  const syncData = () => {
    syncDataBtn(workflowNodeType.source);
  };

  const sampleDataDrawer = () => {
    fetchSampleData(workflowNodeType.source);
  };
  const [edgesConnectedToSourceHandle, setEdgesConnectedToSourceHandle] = useState<CustomObject>({});

  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleOpenChange = (flag: boolean) => {
    setDropdownOpen(flag);
  };

  const addDynamicNodeHandler = (nodeId: string, nodeType: string) => {
    if (nodeType === workflowNodeType.filter) {
      edgesConnectedToSourceHandle[nodeId] < canvasLimits.SOURCE_NODE_CONNECTION_LIMIT
        ? addNode(id, workflowNodeType.filter, getNodes())
        : (() => {
            showAlert(SEGMENT.SOURCE_NODE_CONNECTION_LIMIT, AlertVariant.ERROR);
          })();
    }
  };
  const totalConnections = useCallback((connectedEdges: number, nodeId: string) => {
    setEdgesConnectedToSourceHandle(prevState => ({
      ...prevState,
      [nodeId]: connectedEdges,
    }));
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
    <div className={`source-node-container ${dropdownOpen ? 'opened' : ''}`}>
      <div className="custom-node__header">
        {mainSource.length > 0 ? (
          <div className="header-content">
            <Image src={mainSource[0].icon} alt="source Logo" height={20} width={19} />
            <strong className="header-title">
              {mainSource[0].name} {WORKFLOW.NODES.SOURCE_NODE.MAIN_SOURCE}
            </strong>
          </div>
        ) : (
          <strong className="header-title">{WORKFLOW.NODES.SOURCE_NODE.TITLE}</strong>
        )}
      </div>
      <div className="custom-node__body">
        <SourceSelect
          key="sourceSelector"
          nodeId={id}
          nodeData={data}
          handleId="sourceHandle"
          sourceNodeData={sourceNodeData}
          allSourceConnections={allSourceConnections}
          sourceTableOptions={sourceTableOptions}
          sourcesLoading={sourcesLoading}
          tablesLoading={tablesLoading}
          workflowEditMode={workflowEditMode}
          totalConnections={totalConnections}
        />
      </div>
      <div className="syncData-container">
        {!sourceSyncDataFetched ? (
          <Button
            title={FILTERS.CUSTOM_FILTER.SYNC_DATA}
            type="button"
            variant="text"
            tooltip="Sync source"
            className="sync-data-button"
            color={themeColorPrimaryDefault}
            onClick={syncData}
            IconComponent={() => (
              <Sync height={20} width={20} className={`sync-icon ${syncDataBtnClicked ? 'rotate' : ''}`} />
            )}
          />
        ) : (
          <div className="data-points-text" style={{ color: themeColorPrimaryDefault }}>
            <span className="data-count">{sourceDataCount}</span>|{' '}
            <span>
              <span className="data-percentage" style={{ color: themeColorPrimaryDefault }}>
                100%
              </span>{' '}
              {FILTERS.CUSTOM_FILTER.DATA_POINTS}
            </span>
            <Button
              type="button"
              tooltip="show sample data"
              variant="text"
              className="sample-data-button nopan nodrag"
              onClick={sampleDataDrawer}
              IconComponent={() => <ExternalIcon height={20} width={20} color="#12297D" />}
            />
          </div>
        )}
      </div>
      <div className="node-menu-container">
        {workflowEditMode && (
          <>
            <Button
              variant="primary"
              className="add-node-menu-btn nopan nodrag"
              onClick={handleClick}
              IconComponent={() => <PlusIcon />}
            ></Button>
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
        )}
      </div>
    </div>
  );
};

export default memo(SourceNode);
