import { Badge, Typography } from 'shyftlabs-dsl';

interface StatusButtonProps {
  label: string;
  isChecked: boolean;
  onClick: () => void;
  badgeLabel?: string;
  badgeColor?: string;
}

const StatusButton = ({ label, isChecked, onClick, badgeLabel, badgeColor }: StatusButtonProps) => {
  return (
    <button onClick={onClick} data-checked={isChecked}>
      <Typography>{label}</Typography>
      {isChecked && badgeLabel && badgeColor && (
        <Badge
          backgroundColor={badgeColor}
          label={badgeLabel}
          customStyle={{ name: '', styles: 'padding: 5px 8px; border-radius: 2px; font-size: 14px; font-weight: 600' }}
        />
      )}
    </button>
  );
};

export default StatusButton;
