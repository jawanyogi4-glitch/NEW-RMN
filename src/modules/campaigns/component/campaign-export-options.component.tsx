import React from 'react';
import { Typography, carterColors, CarterRadioGroup } from 'shyftlabs-dsl';
import { ExportOption } from '../container/campaign-export.container';
import styles from '../styles/campaign-export-options.module.scss';

interface CampaignExportOptionsProps {
  selectedOption: ExportOption;
  onOptionChange: (option: ExportOption) => void;
}

const CampaignExportOptionsComponent: React.FC<CampaignExportOptionsProps> = ({ selectedOption, onOptionChange }) => {
  const options = [
    {
      value: 'complete_campaigns' as ExportOption,
      label: 'Complete Campaigns',
    },
    {
      value: 'ad_items_and_creatives' as ExportOption,
      label: 'Ad Items and Creatives',
    },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <Typography variant="body-large-semibold" color={carterColors['text-800']}>
          Export Options
        </Typography>
      </div>

      <div className={styles.content}>
        <Typography variant="body-regular" color={carterColors['text-800']}>
          What do you wish to export?
        </Typography>

        <CarterRadioGroup
          options={options}
          value={selectedOption}
          onValueChange={onOptionChange}
          radioFirst={true}
          textProps={{
            fontSize: '14px',
            fontWeight: '500',
            color: carterColors['text-800'],
          }}
        />
      </div>
    </div>
  );
};

export default CampaignExportOptionsComponent;
