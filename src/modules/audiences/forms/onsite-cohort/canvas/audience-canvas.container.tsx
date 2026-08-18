import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { Node, ReactFlowProvider } from 'reactflow';
import { useSelector } from 'react-redux';

import { Button, PageHeader, showSnackbar, type ButtonColor, type DialogVariant } from 'carter-dsl';
import { FilterNodeIF, FiltersData, SourceNodeIF, WorkflowData } from '@/models';

import { customNodeTypes } from '@/common/constants';

import { getSegmentDetailsById } from '@/services/audience/audience-data-weaver.service';
import { IRootState } from '@/redux/reducers';

import { setNodeNames, setUserCreatingProjectStatus, showCarterDialog } from '@/redux/actions';
import { initialReactflowObject } from '@/common/canvas.helpers';
import { useClearAudienceDraftOnNavigate } from '@/modules/audiences/helper/audiences.helper';
import InternalLayout from '@/layouts/internal-layout/internal-layout';
import { NextPageWithLayout } from '@/types/common';
import useUser from '@/contexts/user-data/user-data.hook';
import SessionStorageService, { SESSION_STORAGE_KEYS } from '@/services/storage/session-storage.service';
import styles from './audience-canvas.module.scss';
import CanvasBuilder from './canvas-builder.component';

type CanvasDialogType = 'discard' | 'publish' | 'goBackUnsaved';

const CANVAS_DIALOGS: Record<
  CanvasDialogType,
  { title: string; content: string; variant: DialogVariant; confirmLabel: string; confirmColor?: ButtonColor }
> = {
  discard: {
    title: 'Discard changes?',
    content: 'This action will discard all unsaved changes in the canvas.',
    variant: 'error',
    confirmLabel: 'Yes, Discard',
    confirmColor: 'negative',
  },
  publish: {
    title: 'Save Audience',
    content: 'This action will save the conditions configured for this audience.',
    variant: 'information',
    confirmLabel: 'Confirm',
  },
  goBackUnsaved: {
    title: 'Go back?',
    content: 'This action will discard all unsaved changes in the canvas.',
    variant: 'warning',
    confirmLabel: 'Confirm',
    confirmColor: 'negative',
  },
};

const Canvas: NextPageWithLayout = () => {
  const router = useRouter();
  const { user } = useUser();
  const { editStatus } = useSelector((state: IRootState) => state.segment);
  const { action, id } = router.query;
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

  // Canvas is always editable for audience segments (no read-only mode in this flow).
  const workflowEditMode = true;
  const [workflowData, setWorkflowData] = useState<WorkflowData>();
  const [saveWorkflowBtnClicked, setSaveWorkflowBtnClicked] = useState<boolean>(false);

  // segment create/existing type
  const createSegment = action === 'create';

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
      showSnackbar({
        message: 'Failed to fetch canvas data please try again later.',
        type: 'error',
        testId: 'audience-canvas-fetch-error',
      });
    }
  };
  useEffect(() => {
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

  const openCanvasDialog = (actionType: CanvasDialogType, onConfirm: () => void) => {
    const { title, content, variant, confirmLabel, confirmColor } = CANVAS_DIALOGS[actionType];
    showCarterDialog({
      title,
      content,
      variant,
      testId: `audience-canvas-${actionType}-dialog`,
      actions: [
        { id: 'cancel', children: 'Cancel', variant: 'secondary' },
        { id: 'confirm', children: confirmLabel, variant: 'primary', color: confirmColor, onClick: onConfirm },
      ],
    });
  };

  const onPressBackButton = () => {
    if (editStatus) {
      openCanvasDialog('goBackUnsaved', () => router.back());
    } else {
      router.back();
    }
  };
  // Clear session draft when navigating away from cohort form/canvas routes
  useClearAudienceDraftOnNavigate(router);
  return (
    <div className={styles.container}>
      <PageHeader
        title={workflowData?.workflowName || 'Audience Canvas'}
        description="Define the conditions used to build this audience."
        sticky
        onBack={onPressBackButton}
        actions={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => openCanvasDialog('discard', () => router.back())}
              data-testid="discard-canvas-button"
            >
              Discard Changes
            </Button>
            <Button
              type="button"
              onClick={() => openCanvasDialog('publish', () => saveWorkflow('projectSave'))}
              data-testid="save-canvas-button"
            >
              Save Conditions
            </Button>
          </>
        }
      />
      {workflowData?.workflowObject && (
        <div className={styles.canvas}>
          <ReactFlowProvider>
            <CanvasBuilder
              flowId={id}
              saveWorkflowBtnClicked={saveWorkflowBtnClicked}
              workflowData={workflowData}
              workflowEditMode={workflowEditMode}
              setSaveWorkflowBtnClicked={setSaveWorkflowBtnClicked}
            />
          </ReactFlowProvider>
        </div>
      )}
    </div>
  );
};

Canvas.getLayout = page => <InternalLayout head={{ title: 'Audience Canvas' }}>{page}</InternalLayout>;

export default Canvas;
