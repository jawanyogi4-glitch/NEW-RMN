import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { Node, ReactFlowProvider } from 'reactflow';
import { useSelector } from 'react-redux';
import _ from 'lodash';

import { Button } from 'shyftlabs-dsl';
import { AudienceCanvasAlert, FilterNodeIF, FiltersData, SourceNodeIF, WorkflowData } from '@/models';
import PageHeader from '@/components/page-header/page-header.component';

import useAlert from '@/contexts/alert/alert.hook';
import useDialog from '@/contexts/dialog/dialog.hook';

import { customNodeTypes } from '@/common/constants';

import { getSegmentDetailsById } from '@/services/audience/audience-data-weaver.service';
import { IRootState } from '@/redux/reducers';

import { setNodeNames, setUserCreatingProjectStatus } from '@/redux/actions';
import { AlertVariant } from '@/contexts/alert/alert.provider';
import { AlertCircleIcon } from '@/lib/icons';
import { initialReactflowObject } from '@/common/canvas.helpers';
import { useClearAudienceDraftOnNavigate } from '@/modules/audiences/helper/audiences.helper';
import { COMMON } from '@/common/display-strings';
import { colors } from '@/lib/material-ui/theme';
import NewThemeLayout from '@/layouts/new-theme-layout/new-theme-layout';
import useUser from '@/contexts/user-data/user-data.hook';
import SessionStorageService, { SESSION_STORAGE_KEYS } from '@/services/storage/session-storage.service';
import styles from '../styles/audience-canvas.module.scss';
import CanvasBuilder from '../components/canvas-components/canvas-builder.component';

const Canvas = () => {
  const router = useRouter();
  const { showAlert } = useAlert();
  const { showDialog } = useDialog();
  const { user } = useUser();
  const { editStatus } = useSelector((state: IRootState) => state.segment);
  const { query } = router;
  const { action, id } = query;
  const [parsedCohortFormValues, setParsedCohortFormValues] = useState<any>(null);
  const sessionStorageService = useMemo(() => new SessionStorageService(), []);

  useEffect(() => {
    const workflowData = sessionStorageService.getItem(SESSION_STORAGE_KEYS.AUDIENCE_WORKFLOW_DATA);
    if (workflowData) {
      try {
        const convertedCohortFormJson = JSON.parse(workflowData);
        setParsedCohortFormValues({
          ...convertedCohortFormJson,
          reactflowDetails: convertedCohortFormJson.reactflowJson || initialReactflowObject(),
        });
      } catch (error) {
        console.error('Failed to parse audience workflow data: ', error);
      }
    }
  }, [sessionStorageService]);
  const [canvasFor, setCanvasFor] = useState<string>('segment');

  // workflow mode read/edit
  const [workflowEditMode, setWorkflowEditMode] = useState<boolean>(true);
  const [workflowData, setWorkflowData] = useState<WorkflowData>();
  const [saveWorkflowBtnClicked, setSaveWorkflowBtnClicked] = useState<boolean>(false);

  // segment create/existing type
  const createSegment = action === 'create';

  useEffect(() => {
    // This will run whenever the query changes
    setWorkflowEditMode(true);
    setCanvasFor('segment');
  }, [query]);

  useEffect(() => {
    if (createSegment) {
      setUserCreatingProjectStatus(id as string);
    }
  }, []);

  useEffect(() => {
    if (parsedCohortFormValues) {
      setWorkflowData(patchCanvasData());
    }
  }, [parsedCohortFormValues]);

  const patchCanvasData = () => {
    const nodeNames = parsedCohortFormValues?.reactflowDetails?.nodes
      ?.filter((node: Node<SourceNodeIF> | Node<FilterNodeIF>) => node.type !== customNodeTypes.customSource)
      .reduce((prevState: FiltersData, currentNode: Node<FilterNodeIF>) => {
        return {
          ...prevState,
          [currentNode.id]: currentNode.data.nodeName,
        };
      }, {} as FiltersData);
    setNodeNames(nodeNames);
    return {
      workflowObject: parsedCohortFormValues?.reactflowDetails,
      workflowName: parsedCohortFormValues?.cohortName,
      workFlowId: parsedCohortFormValues?.id,
      selectedSource: parsedCohortFormValues?.reactflowDetails?.nodes.filter(
        (node: Node<SourceNodeIF> | Node<FilterNodeIF>) => node.type === customNodeTypes.customSource,
      )[0].data?.source,
      selectedTable: parsedCohortFormValues?.reactflowDetails?.nodes.filter(
        (node: Node<SourceNodeIF> | Node<FilterNodeIF>) => node.type === customNodeTypes.customSource,
      )[0].data.sourceTable,
      filtersNodeData: parsedCohortFormValues?.reactflowDetails?.nodes
        .filter((node: Node<SourceNodeIF> | Node<FilterNodeIF>) => node.type === customNodeTypes.customFilter)
        .reduce((prevValue: FiltersData, nodeData: Node<FilterNodeIF>) => {
          prevValue[nodeData.id] = {
            nodeName: nodeData.data?.nodeName,
            conditions: nodeData.data?.conditions,
            branchName: nodeData.data?.branchName,
            persistData: nodeData.data?.persistData,
            level: nodeData.data?.level,
            syncDataFetched: false,
            removedEdgeNodesReset: false,
            disableColumnSelect: false,
            syncFilterDataBtnClicked: false,
            filterDataCount: { count: 0, percent: 0 },
          };
          return prevValue;
        }, {} as FiltersData),
      cohortFormData: parsedCohortFormValues,
    };
  };

  useEffect(() => {
    setNodeNames({});
  }, []);

  const getReactFlowObject = async (canvasId: string) => {
    try {
      if (canvasId) {
        const { data } = await getSegmentDetailsById(canvasId, user?.id);
        const fetchedWorkflowData = {
          workflowObject: data.detail.reactflow_json,
          workflowName: data.detail.segment_name,
          workFlowId: data.detail.segment_id,
          selectedSource: data.detail.reactflow_json?.nodes.filter(
            (node: Node<SourceNodeIF> | Node<FilterNodeIF>) => node.type === customNodeTypes.customSource,
          )[0].data?.source,
          selectedTable: data.detail.reactflow_json?.nodes.filter(
            (node: Node<SourceNodeIF> | Node<FilterNodeIF>) => node.type === customNodeTypes.customSource,
          )[0].data.sourceTable,
          filtersNodeData: data.detail.reactflow_json?.nodes
            .filter((node: Node<SourceNodeIF> | Node<FilterNodeIF>) => node.type === customNodeTypes.customFilter)
            .reduce((prevValue: FiltersData, nodeData: Node<FilterNodeIF>) => {
              return {
                ...prevValue,
                [nodeData.id]: {
                  conditions: nodeData.data?.conditions,
                  branchName: nodeData.data?.branchName,
                  persistData: nodeData.data?.persistData,
                  level: nodeData.data?.level,
                  syncDataFetched: false,
                  removedEdgeNodesReset: false,
                  disableColumnSelect: false,
                  syncFilterDataBtnClicked: false,
                  filterDataCount: { count: 0, percent: 0 },
                },
              };
            }, {} as FiltersData),
        };

        const nodeNames = data.detail.reactflow_json?.nodes
          ?.filter((node: Node<SourceNodeIF> | Node<FilterNodeIF>) => node.type !== customNodeTypes.customSource)
          .reduce((prevState: FiltersData, currentNode: Node<FilterNodeIF>) => {
            return {
              ...prevState,
              [currentNode.id]: currentNode.data.nodeName,
            };
          }, {} as FiltersData);
        setNodeNames(nodeNames);
        setWorkflowData((prevState: WorkflowData | any) => {
          return {
            ...fetchedWorkflowData,
            cohortFormData: prevState?.cohortFormData,
          };
        });
      }
    } catch (error) {
      console.error('Error fetching canvas details: ', error);
      showAlert('Failed to fetch canvas data please try again later.', AlertVariant.ERROR);
    }
  };
  useEffect(() => {
    setCanvasFor('segment');
    const workflowData = sessionStorageService.getItem(SESSION_STORAGE_KEYS.AUDIENCE_WORKFLOW_DATA);
    if (!workflowData) {
      getReactFlowObject(id as string);
    }
  }, [id, sessionStorageService]);
  // save workflow button action
  const saveWorkflow = (saveAs = '') => {
    if (saveAs === 'projectSave') {
      setSaveWorkflowBtnClicked(true);
    }
  };

  const handleCanvasAction = (actionType: string) => {
    const alertModalStrings: AudienceCanvasAlert = {
      discard: {
        title: 'Discard changes?',
        message: 'This action will Discard all unsaved changes',
        color: colors.red400,
        confirmBtnPropsText: 'Yes Discard',
        confirmBtnPropsColor: 'error',
        serviceFunction: () => router.back(),
      },
      publish: {
        title: 'Save Audience',
        message: 'This action will save the audience',
        color: colors.blue700,
        confirmBtnPropsText: 'Confirm',
        confirmBtnPropsColor: 'info',
        serviceFunction: () => saveWorkflow('projectSave'),
      },
      goBackUnsaved: {
        title: 'Go back?',
        message: 'This action will discard all unsaved changes in canvas',
        color: colors.red400,
        confirmBtnPropsText: 'Confirm',
        confirmBtnPropsColor: 'warning',
        serviceFunction: () => router.back(),
      },
    };
    showDialog({
      title: alertModalStrings[actionType].title,
      titleProps: {
        icon: <AlertCircleIcon color={alertModalStrings[actionType].color} />,
      },
      message: alertModalStrings[actionType].message,
      confirmBtnProps: {
        text: alertModalStrings[actionType].confirmBtnPropsText,
        color: alertModalStrings[actionType].confirmBtnPropsColor,
      },
      rejectBtnProps: {
        text: 'Cancel',
        color: 'inherit',
      },
      confirmHandler: () => {
        alertModalStrings[actionType].serviceFunction();
      },
      rejectHandler: () => {},
    });
  };
  const onPressBackButton = () => {
    if (editStatus) {
      handleCanvasAction('goBackUnsaved');
    } else {
      router.back();
    }
  };
  // Clear session draft when navigating away from cohort form/canvas routes
  useClearAudienceDraftOnNavigate(router);
  return (
    <div className={styles.container}>
      <PageHeader
        title={workflowData?.workflowName}
        showBackButton
        backUrl="/audiences"
        onPressBackButton={onPressBackButton}
        ActionComponent={() => (
          <div className={styles.header_container}>
            {canvasFor === 'segment' && (
              <div>
                <Button
                  className="custom-button-style"
                  label="Discard Changes"
                  title={COMMON.CANCEL}
                  type="button"
                  size="small"
                  variant="text-only"
                  onClick={() => handleCanvasAction('discard')}
                />
              </div>
            )}
            {canvasFor === 'segment' && (
              <Button
                className="custom-button-style"
                label="Save Conditions"
                variant="primary"
                size="small"
                onClick={() => handleCanvasAction('publish')}
              />
            )}
          </div>
        )}
      />
      <div>
        {workflowData?.workflowObject && (
          <div>
            <ReactFlowProvider>
              <CanvasBuilder
                flowId={id}
                canvasFor={canvasFor}
                saveWorkflowBtnClicked={saveWorkflowBtnClicked}
                workflowData={workflowData}
                workflowEditMode={workflowEditMode}
                setSaveWorkflowBtnClicked={setSaveWorkflowBtnClicked}
              />
            </ReactFlowProvider>
          </div>
        )}
      </div>
    </div>
  );
};

Canvas.getLayout = (page: boolean | React.ReactChild | React.ReactFragment | React.ReactPortal | null | undefined) => {
  return <NewThemeLayout>{page}</NewThemeLayout>;
};

export default Canvas;
