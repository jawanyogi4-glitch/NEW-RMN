import InternalLayout from '@/layouts/internal-layout/internal-layout';
import ParentCompanyForm from '../components/parent-company-form.component';

const ParentCompanyEditContainer = () => <ParentCompanyForm />;

ParentCompanyEditContainer.getLayout = (
  page: boolean | React.ReactPortal | null | undefined,
) => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default ParentCompanyEditContainer;
