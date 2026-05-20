import { FC } from 'react';
import { Typography, carterColors, Badge } from 'shyftlabs-dsl';
import { AlertTriangle, XCircle, CheckIcon } from 'lucide-react';
import { PrePublishCheck } from '../../helpers/media-plan-types';
import styles from '../../styles/pre-publish-checklist.module.scss';

interface PrePublishChecklistProps {
  checks: PrePublishCheck[];
  readyScore: number;
}

export const PrePublishChecklist: FC<PrePublishChecklistProps> = ({ checks, readyScore }) => {
  const getStatusIcon = (status: 'passed' | 'warning' | 'error') => {
    switch (status) {
      case 'passed':
        return (
          <div className={styles.checkIconPassed}>
            <CheckIcon size={20} color={carterColors['green-500']} />
          </div>
        );
      case 'warning':
        return <AlertTriangle size={20} color={carterColors['yellow-700']} />;
      case 'error':
        return <XCircle size={20} color={carterColors['red-500']} />;
    }
  };

  // const getBadgeVariant = (status: 'passed' | 'warning' | 'error'): BadgesProps['variant'] => {
  //   switch (status) {
  //     case 'passed':
  //       return 'info';
  //     case 'warning':
  //       return 'secondary';
  //     case 'error':
  //       return 'primaryDanger';
  //   }
  // };

  // const getStatusLabel = (status: 'passed' | 'warning' | 'error') => {
  //   switch (status) {
  //     case 'passed':
  //       return 'Passed';
  //     case 'warning':
  //       return 'Warning';
  //     case 'error':
  //       return 'Error';
  //   }
  // };

  const getScoreColor = (score: number) => {
    if (score >= 80) return carterColors['green-500'];
    if (score >= 60) return carterColors['yellow-700'];
    return carterColors['red-500'];
  };

  const readyLabel = () => {
    if (readyScore >= 80) return 'Almost Ready';
    if (readyScore >= 60) return 'Needs Attention';
    return 'Not Ready';
  };

  const passedCount = checks.filter(check => check.status === 'passed').length;
  const warningCount = checks.filter(check => check.status === 'warning').length;
  const errorCount = checks.filter(check => check.status === 'error').length;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Pre-Publish Checklist
          </Typography>
          <div className={styles.summaryBadges}>
            <Badge
              variant="info"
              label={`${passedCount} Passed`}
              backgroundColor={carterColors['green-200']}
              color={carterColors['green-500']}
            />
            {warningCount > 0 && (
              <Badge
                variant="secondary"
                label={`${warningCount} Warning${warningCount > 1 ? 's' : ''}`}
                backgroundColor={carterColors['yellow-700']}
                color="#ffffff"
              />
            )}
            {errorCount > 0 && (
              <Badge variant="primaryDanger" label={`${errorCount} Error${errorCount > 1 ? 's' : ''}`} />
            )}
          </div>
        </div>
      </div>

      <div className={styles.content}>
        <div className={styles.scoreSection}>
          <div
            className={styles.scoreRing}
            style={
              {
                '--score': readyScore,
                '--score-color': getScoreColor(readyScore),
              } as React.CSSProperties
            }
          >
            <div className={styles.scoreInner}>
              <Typography variant="h3-semibold" color={getScoreColor(readyScore)}>
                {readyScore}
                <span className={styles.scoreDenom}>/100</span>
              </Typography>
            </div>
          </div>
          <Typography variant="caption-semibold" color={getScoreColor(readyScore)}>
            {readyLabel()}
          </Typography>
        </div>
        <div className={styles.checksList}>
          {checks.map(check => (
            <div key={check.id} className={styles.checkItem}>
              <div className={styles.checkIcon}>{getStatusIcon(check.status)}</div>
              <div className={styles.checkContent}>
                <div className={styles.checkHeader}>
                  <Typography variant="body-semibold" color={carterColors['text-900']}>
                    {check.title}
                  </Typography>
                </div>
                <Typography variant="body-regular" color={carterColors['text-600']}>
                  {check.description}
                </Typography>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
