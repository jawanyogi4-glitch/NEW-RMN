import Axios, { AxiosInstance } from 'axios';
import { getAppBaseUrl } from '@/common/helpers';

const axios: AxiosInstance = Axios.create({
  baseURL: `${getAppBaseUrl()}/api/dataweaver`,
});

export default axios;
