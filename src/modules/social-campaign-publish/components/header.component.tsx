import { PageHeader } from 'carter-dsl';
interface IPublishMediaPlanHeader {
  onBackClick: () => void;
  ActionComponent?: React.ComponentType;
  VersionSelectorComponent?: React.ComponentType;
  backTitle: string;
  status?: string;
  isLoading?: boolean;
}

const MediaPlanHeader = ({
  onBackClick,
  ActionComponent,
  VersionSelectorComponent,
  status,
  isLoading,
}: IPublishMediaPlanHeader) => {
  return (
    <PageHeader
      onBack={onBackClick}
      loading={isLoading}
      title="Media Plan Summary"
      breadcrumbs={[{ label: 'Media Planner' }]}
      badge={{ children: status ?? '', status: 'positive' }}
      description={VersionSelectorComponent && ((<VersionSelectorComponent />) as any)}
      actions={ActionComponent ? <ActionComponent /> : null}
    />
  );
};

export default MediaPlanHeader;
