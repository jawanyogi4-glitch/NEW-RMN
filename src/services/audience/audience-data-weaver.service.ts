import { AudienceType, Segment, SegmentBase } from '@/models';
import logger from '@/common/logger';
import { getAppBaseUrl } from '@/common/helpers';
import { HttpService } from '../network/http.service';

const httpService = new HttpService({ baseUrl: `${getAppBaseUrl()}/api/dataweaver` });
const httpServiceRaw = new HttpService({ baseUrl: `${getAppBaseUrl()}/api/dataweaver`, rawResponse: true });

export const getSegments = async (
  page: number = 1,
  pageSize: number = 10,
  search: string = '',
  sort: string = '',
  status: string = '',
  type: string = '',
  userId: string = '',
  options: { silent?: boolean } = {},
): Promise<{ data: Segment[]; count: number } | unknown> => {
  try {
    const params: any = {
      page,
      page_size: pageSize,
      search_param: search,
      sort_param: sort,
      user_id: userId,
    };
    if (status) {
      params.is_active = status;
    }

    if (type) {
      params.type = type;
    }
    if (userId) {
      const response = await httpService.get('/segments', {
        params: params,
        silent: options.silent,
      });
      return {
        data: response.detail.data.map((segment: any) => {
          const segmentData: Segment = {
            advertisersList: segment.advertiser_list,
            createdAt: new Date(segment.created_at),
            createdBy: null,
            description: segment.description,
            executionStatus: segment.execution_status,
            id: segment._id,
            isActive: segment.is_active,
            isOpenToAll: segment.is_open_to_all,
            percent_data: segment.percent_data || null,
            name: segment.segment_name,
            type: segment.type || null,
            lastSync: segment.last_sync ? new Date(segment.last_sync) : null,
            lastSuccessfulSync: segment.last_successful_sync ? new Date(segment.last_successful_sync) : null,
            updateAt: segment.updated_at ? new Date(segment.updated_at) : null,
            updateBy: segment.updated_by || null,
          };
          return segmentData;
        }),
        count: response.detail.count,
      };
    } else {
      return {
        data: [],
        count: 0,
      };
    }
  } catch (err) {
    logger.error(err, 'Error while getting segments.');
    return err;
  }
};

export const getSegmentNames = async (
  search: string = '',
  options: { silent?: boolean } = {},
): Promise<SegmentBase | any> => {
  try {
    const response = await httpService.get('/segments/names', {
      params: {
        search_param: search,
      },
      silent: options.silent,
    });

    const segmentNames: SegmentBase[] = response?.detail.map((segmentData: any) => ({
      name: segmentData.segment_name,
      id: segmentData._id,
      type: segmentData.type,
    }));

    return segmentNames;
  } catch (err) {
    logger.error(err, 'Error while getting segment names.');
    return err;
  }
};

export const createSegment = async (
  type: string,
  segmentName: string,
  desc: string = '',
  isOpenToAll: boolean,
  advertiserList: Array<string>,
  userId: string | undefined,
  data: any,
  schedule: any,
) => {
  try {
    const apiData: any = {
      segment_name: segmentName,
      user_id: userId,
      is_open_to_all: isOpenToAll,
      description: desc,
      advertiser_list: advertiserList.map((adv: any) => adv.value),
      type,
    };
    if (type !== AudienceType.CSV) {
      apiData.schedule = schedule;
    }
    if (type === AudienceType.COMBINATION) {
      apiData.segment1 = data.segment1;
      apiData.operation = data.operation;
      apiData.segment2 = data.segment2;
    }
    if (type === AudienceType.DYNAMIC) {
      apiData.reactflow_json = JSON.stringify(data.reactflowJson);
    }
    if (type === AudienceType.CSV) {
      apiData.uploaded_file_url = data.fileUrl;
    }
    const response = await httpServiceRaw.post('/segments/create', apiData);
    return response;
  } catch (err: any) {
    logger.error(err, 'Error while creating segment.');
    return err;
  }
};

export const editSegment = async (
  type: string,
  segmentName: string,
  desc: string = '',
  isOpenToAll: boolean,
  advertiserList: Array<string>,
  userId: string,
  data: any,
  schedule: any,
  id: string = '',
) => {
  try {
    const apiData: any = {
      segment_name: segmentName,
      user_id: userId,
      is_open_to_all: isOpenToAll,
      description: desc,
      advertiser_list: advertiserList.map((adv: any) => adv.value),
      type,
    };
    if (type !== AudienceType.CSV) {
      apiData.schedule = schedule;
    }
    if (type === AudienceType.COMBINATION) {
      apiData.segment1 = data.segment1;
      apiData.operation = data.operation;
      apiData.segment2 = data.segment2;
    }
    if (type === AudienceType.DYNAMIC) {
      apiData.reactflow_json = JSON.stringify(data.reactflowJson);
    }
    if (type === AudienceType.CSV) {
      apiData.uploaded_file_url = data.fileUrl;
    }
    const response = await httpServiceRaw.post(`/segments/update/${id}`, apiData);
    return response;
  } catch (err: any) {
    logger.error(err, 'Error while updating segment.');
    return err;
  }
};

export const getSegmentDetailsById = async (
  segmentId: string,
  userId: string = '',
  options: { silent?: boolean } = {},
): Promise<any> => {
  try {
    const response = await httpServiceRaw.get(`/segments/${segmentId}`, {
      params: {
        user_id: userId,
      },
      silent: options.silent,
    });

    return response;
  } catch (err) {
    logger.error(err, 'Error while getting segment details.');
    return err;
  }
};

export const getConnectionNames = async (connectionType: string) => {
  try {
    const response = await httpService.get(`/segments/${connectionType}/get-connection-names`);
    return response;
  } catch (error) {
    console.error('Error fetching Names List:', error);
    throw new Error('Failed to fetch name List');
  }
};

export const getTableNames = async (connectionId: string) => {
  try {
    const response = await httpService.get(`/segments/get-table-names/${connectionId}`);
    return response;
  } catch (error) {
    console.error('Error fetching Names List:', error);
    throw new Error('Failed to fetch name List');
  }
};

export const getTableSchema = async (table_id: string) => {
  try {
    const response = await httpService.get(`/segments/${table_id}/get-schema`);
    return response;
  } catch (error) {
    console.error('Error fetching source schema table columns:', error);
    throw new Error('Failed to fetch source schema table columns');
  }
};

export const syncSourceData = async (tableId: string) => {
  try {
    const response = await httpServiceRaw.get(`/segments/${tableId}/sync-data-count`);
    return response;
  } catch (error) {
    console.error('Error fetching source node data count', error);
    throw new Error('Failed to fetch source node data count');
  }
};

export const getSampleData = async (linkedTableId: string) => {
  try {
    const response = await httpService.get(`/segments/${linkedTableId}/get-source-sample-data`);
    return response;
  } catch (error) {
    console.error('Error fetching sample data:', error);
    throw new Error('Error fetching source sample');
  }
};

export const syncSegmentFilterData = async (reactFlowJson: string, sourceTableId: string, nodeId: string) => {
  try {
    const response = await httpServiceRaw.post(`/segments/${sourceTableId}/sync-filter-data`, {
      reactflow_json: reactFlowJson,
      filter_id: nodeId,
    });
    return response;
  } catch (error) {
    console.error('Error fetching filter node data count', error);
    throw new Error('Failed to fetch filter node data count');
  }
};

export const syncSegmentSampleData = async (segmentId: string, reactFlowJson: string, nodeId: string) => {
  try {
    const response = await httpService.post(`/segments/${segmentId}/get-sample-data`, {
      reactflow_json: reactFlowJson,
      filter_id: nodeId,
    });
    return response;
  } catch (error) {
    console.error('Error fetching filter node data', error);
    throw new Error('Failed to fetch filter node data');
  }
};

export const setSegmentStatus = async (segmentIds: string[], status: boolean, userId: string): Promise<any> => {
  try {
    const response = await httpService.put(`/segments/edit-status`, {
      segment_ids: segmentIds,
      is_active: status,
      user_id: userId,
    });

    return response;
  } catch (err) {
    logger.error(err, 'Error while updating segment status.');
    return err;
  }
};
