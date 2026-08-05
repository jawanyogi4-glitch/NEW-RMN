import { FC } from 'react';
import { AlertTriangle, XCircle, CheckIcon } from 'lucide-react';
import { Card, carterColors, Chip, Typography } from 'carter-dsl';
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
        return <CheckIcon size={20} color={carterColors['green-700']} />;
      case 'warning':
        return <AlertTriangle size={20} color={carterColors['yellow-700']} />;
      case 'error':
        return <XCircle size={20} color={carterColors['red-700']} />;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return carterColors['green-600'];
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
    <Card className={styles.container}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <Typography variant="body-strong">Pre-Publish Checklist</Typography>
          <div className={styles.summaryBadges}>
            <Chip intent="positive" label={`${passedCount} Passed`} />
            {warningCount > 0 && (
              <Chip intent="warning" label={`${warningCount} Warning${warningCount > 1 ? 's' : ''}`} />
            )}
            {errorCount > 0 && <Chip intent="negative" label={`${errorCount} Error${errorCount > 1 ? 's' : ''}`} />}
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
              <Typography variant="heading-display" color={getScoreColor(readyScore)}>
                {readyScore}
                <span className={styles.scoreDenom}>/100</span>
              </Typography>
            </div>
          </div>
          <Chip
            label={readyLabel()}
            intent={readyScore >= 80 ? 'positive' : readyScore >= 60 ? 'warning' : 'negative'}
          />
        </div>
        <div className={styles.checksList}>
          {checks.map(check => (
            <Card key={check.id} className={styles.checkItem}>
              <div
                className={styles.checkIcon}
                style={{
                  backgroundColor:
                    check.status === 'passed'
                      ? carterColors['green-200']
                      : check.status === 'warning'
                      ? carterColors['yellow-200']
                      : carterColors['red-200'],
                }}
              >
                {getStatusIcon(check.status)}
              </div>
              <div className={styles.checkContent}>
                <Typography variant="body-strong" color={carterColors['text-secondary']}>
                  {check.title}
                </Typography>
                <Typography variant="label-default" color={carterColors['text-tertiary']}>
                  {check.description}
                </Typography>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </Card>
  );
};
