import InternalLayout from '@/layouts/internal-layout/internal-layout';
import ParentCompanyForm from '../components/parent-company-form.component';

const CreateParentCompanyContainer = () => <ParentCompanyForm />;

CreateParentCompanyContainer.getLayout = (
  page: boolean | React.ReactPortal | null | undefined,
) => {
  return <InternalLayout>{page}</InternalLayout>;
};

export default CreateParentCompanyContainer;
