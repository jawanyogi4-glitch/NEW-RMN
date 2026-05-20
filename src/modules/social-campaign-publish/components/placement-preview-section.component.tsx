import { FC, useMemo } from 'react';
import { Typography, Badge, CarterTabs, CarterTabType, carterColors } from 'shyftlabs-dsl';
import { formatMediaPlanPlacementGroupKey } from '@/common/helpers';
import styles from '../styles/placement-preview-section.module.scss';
import { CreativePreviewMedia } from './creative-preview-media.component';

const previewImage = (p: Record<string, unknown>) => {
  const candidates = ['previewUrl', 'thumbnailUrl', 'assetUrl', 'imageUrl'];
  for (const k of candidates) {
    const v = p[k];
    if (typeof v === 'string' && v.trim()) return v;
  }
  return '';
};

const headlineText = (p: Record<string, unknown>) => {
  const h = p.headline || p.title || p.name || p.placementName;
  return typeof h === 'string' ? h : '—';
};

const linkText = (p: Record<string, unknown>) => {
  const u = p.linkUrl || p.destinationUrl || p.globalUrl || p.url;
  return typeof u === 'string' ? u : '';
};

function groupPlacements(items: any[]): { key: string; items: any[] }[] {
  const map = new Map<string, any[]>();
  items.forEach((p) => {
    if (!p || typeof p !== 'object') return;
    const raw = String((p as any).placementName || (p as any).name || 'Placement');
    const token = raw.split(/[\s(/]/)[0]?.trim() || 'Placement';
    const key = formatMediaPlanPlacementGroupKey(token);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(p);
  });
  if (map.size === 0) return [{ key: 'Placements', items }];
  return Array.from(map.entries()).map(([key, arr]) => ({ key, items: arr }));
}

interface PlacementPreviewSectionProps {
  items: any[];
  showNewBadge: boolean;
}

export const PlacementPreviewSection: FC<PlacementPreviewSectionProps> = ({ items, showNewBadge }) => {
  const groups = useMemo(() => groupPlacements(items), [items]);

  const cards = (groupItems: any[], offset: number) => (
    <div className={styles.cardGrid}>
      {groupItems.map((p, i) => {
        const row = p as Record<string, unknown>;
        const img = previewImage(row);
        const headline = headlineText(row);
        const link = linkText(row);
        return (
          <div key={`${offset}-${i}`} className={styles.placementCard}>
            {showNewBadge && (
              <div className={styles.newBadge}>
                <Badge variant="info" label="New" />
              </div>
            )}
            {img ? (
              <div className={styles.previewThumb}>
                <CreativePreviewMedia src={img} className={styles.previewImg} />
              </div>
            ) : (
              <div className={styles.previewPlaceholder}>
                <Typography variant="caption-regular" color={carterColors['text-500']}>
                  Preview
                </Typography>
              </div>
            )}
            <div className={styles.cardTitle}>
              <Typography variant="caption-semibold" color={carterColors['text-900']}>
                Card {i + 1}
              </Typography>
            </div>
            <div className={styles.headline}>
              <Typography variant="caption-regular" color={carterColors['text-700']}>
                {headline}
              </Typography>
            </div>
            {link ? (
              <div className={styles.link}>
                <Typography variant="caption-regular" color={carterColors['brand-600']}>
                  {link.length > 48 ? `${link.slice(0, 45)}…` : link}
                </Typography>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );

  if (!items?.length) return null;

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <Typography variant="body-semibold" color={carterColors['text-900']}>
          Placement Preview
        </Typography>
        <Badge variant="secondary" label={`${items.length} Placements`} />
      </div>

      {groups.length <= 1 ? (
        cards(groups[0]?.items || items, 0)
      ) : (
        <CarterTabs
          noPadding
          variant="pill"
          tabs={
            groups.map(
              (g, gi): CarterTabType => ({
                title: (
                  <span className={styles.tabTitle}>
                    {g.key}
                    <Badge variant="primary" label={String(g.items.length).padStart(2, '0')} />
                  </span>
                ),
                component: () => cards(g.items, gi),
              }),
            ) as CarterTabType[]
          }
        />
      )}
    </div>
  );
};
