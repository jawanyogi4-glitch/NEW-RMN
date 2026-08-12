import React, { useState, useEffect, useMemo, useCallback, useImperativeHandle, forwardRef, useRef } from 'react';
import { Clock, LockKeyhole, LockKeyholeOpen } from 'lucide-react';
import { Button, Callout, carterColors, TextField, Typography } from 'carter-dsl';
import { budgetMultiplyByHundred } from '@/common/social.helper';
import { CarterDialog, useDialogActions } from '@/components/carter-dialog';
import styles from '../../styles/media-plan-budget-section.module.scss';
import { BudgetPieChartSliderProps, BudgetPieChartSliderRef } from './range-slider.types';

const DEFAULT_COLOR = carterColors['info-500'];
const DialogActionsSync = ({
  isDirty,
  amountCents,
  onSave,
  onCancel,
}: {
  isDirty: boolean;
  amountCents: number[];
  onSave: (values: number[]) => void;
  onCancel: () => void;
}) => {
  const { updateAction } = useDialogActions();

  useEffect(() => {
    updateAction('cancel', { onClick: onCancel });
  }, [onCancel, updateAction]);

  useEffect(() => {
    updateAction('confirm', {
      disabled: !isDirty,
      onClick: () => onSave(amountCents.map(v => budgetMultiplyByHundred(v))),
    });
  }, [isDirty, amountCents, onSave, updateAction]);

  return null;
};

export const MediaPlanChartSlider = forwardRef<BudgetPieChartSliderRef, BudgetPieChartSliderProps>(
  ({ segments, onSave, onCancel }, ref) => {
    const [lockedIndices, setLockedIndices] = useState<Set<number>>(new Set());
    const [percentages, setPercentages] = useState<number[]>(segments.map(s => s.value));
    const [amountCents, setAmountCents] = useState<number[]>(segments.map(s => s.amount));
    const totalMediaPlanBudget = segments.reduce((sum, segment) => sum + segment.amount, 0);
    const initialAmounts = useRef<number[]>(segments.map(s => s.amount));
    const [activeInput, setActiveInput] = useState<{
      index: number;
      type: 'percentage' | 'amount';
      raw: string;
    } | null>(null);

    useEffect(() => {
      initialAmounts.current = segments.map(s => s.amount);
      setPercentages(segments.map(s => s.value));
      setAmountCents(segments.map(s => s.amount));
    }, [segments]);

    const isDirty = useMemo(
      () => amountCents.some((v, i) => Math.abs(v - (initialAmounts.current[i] ?? v)) > 0.01),
      [amountCents],
    );

    useImperativeHandle(ref, () => ({
      getCurrentValues: () => percentages,
      saveCurrentValues: () => {
        let normalizedValues: number[];
        normalizedValues = amountCents.map(data => budgetMultiplyByHundred(data));
        onSave(normalizedValues);
      },
    }));

    const data = useMemo(
      () =>
        segments.map((segment, index) => ({
          name: segment.label,
          value: percentages[index] || 0,
          color: segment.color,
          logo: segment?.logo || '',
          amount: amountCents[index] || 0,
          floorBudgetCents: segment.floorBudgetCents / 100 || 0,
        })),
      [segments, percentages, amountCents],
    );

    // Ensures:
    // - Sum of all percentages is always exactly 100% (no more, no less)
    // - Sum of all amounts always equals totalMediaPlanBudget (no more, no less)
    // - Updating one value automatically adjusts other values to maintaining total constraints
    // - Locked items:
    //   - can be edited manually
    //   - are not affected by changes in other items
    //   - still respect total constraints
    // - No value can go below its floor (floorBudgetCents)

    const handleValueChange = useCallback(
      (index: number, newValue: number, type: 'percentage' | 'amount') => {
        const isPercentage = type === 'percentage';
        const currentValues = isPercentage ? percentages : amountCents;
        const setValues = isPercentage ? setPercentages : setAmountCents;
        const target = isPercentage ? 100 : totalMediaPlanBudget;

        // return if all records are locked
        if (lockedIndices.size === currentValues.length) return;

        // Count unlocked items
        const unlockedCount = currentValues.filter((_, i) => !lockedIndices.has(i)).length;

        const isCurrentLocked = lockedIndices.has(index);

        // return if, only one unlocked item left and not a current one
        if (!isCurrentLocked && unlockedCount === 1) {
          return;
        }

        const getFloor = (i: number) =>
          isPercentage
            ? (segments[i].floorBudgetCents / 100 / totalMediaPlanBudget) * 100
            : segments[i].floorBudgetCents / 100;

        const newValues = [...currentValues];

        // Calculate total floors of all items to check if any adjustment is possible
        const totalFloors = newValues.reduce((sum, _, i) => sum + getFloor(i), 0);

        // If total floors equals target, no changes allowed (all at minimum)
        if (Math.abs(totalFloors - target) < 0.01) {
          return;
        }

        // max allowed value
        let used = 0;

        newValues.forEach((val, i) => {
          if (i !== index) {
            if (lockedIndices.has(i)) {
              used += Math.max(val, getFloor(i));
            } else {
              used += getFloor(i);
            }
          }
        });

        const maxAllowed = target - used;

        // floor + cap with maxAllowed
        const floor = getFloor(index);

        // Clamp to [floor, maxAllowed] and round to the same precision used throughout
        // (1 decimal for %, 2 for $) so the sum of newValues stays exactly on target.
        const clampedValue = Number(Math.max(floor, Math.min(newValue, maxAllowed)).toFixed(isPercentage ? 1 : 2));

        // If clamped value equals floor and floor is the current value, no change needed
        if (Math.abs(clampedValue - currentValues[index]) < 0.01) {
          return;
        }

        newValues[index] = clampedValue;

        // Reset others to base (locked = keep, unlocked = floor)
        const adjustable: number[] = [];
        let remaining = target - newValues[index];

        newValues.forEach((val, i) => {
          if (i !== index) {
            if (lockedIndices.has(i)) {
              newValues[i] = Math.max(val, getFloor(i));
              remaining -= newValues[i];
            } else {
              const floorVal = getFloor(i);
              newValues[i] = floorVal;
              remaining -= floorVal;
              adjustable.push(i);
            }
          }
        });

        // Distribute remaining
        if (remaining > 0 && adjustable.length > 0) {
          let distributed = 0;

          adjustable.forEach((i, idx) => {
            if (idx === adjustable.length - 1) {
              newValues[i] = Number((newValues[i] + (remaining - distributed)).toFixed(isPercentage ? 1 : 2));
            } else {
              const extra = Number((remaining / adjustable.length).toFixed(isPercentage ? 1 : 2));
              newValues[i] = Number((newValues[i] + extra).toFixed(isPercentage ? 1 : 2));
              distributed += extra;
            }
          });
        }

        setValues(newValues);

        // Sync other representation.
        // - Locked items (except the one being changed) keep their exact existing value to avoid rounding drift.
        // - The last non-locked, non-index item absorbs any rounding remainder so the sum invariant is exact.
        if (isPercentage) {
          const newAmounts = newValues.map((v, i) =>
            lockedIndices.has(i) && i !== index
              ? amountCents[i]
              : Number(((v / 100) * totalMediaPlanBudget).toFixed(2)),
          );
          const correctionIdx = newAmounts.reduce(
            (last, _, i) => (!lockedIndices.has(i) && i !== index ? i : last),
            -1,
          );
          if (correctionIdx >= 0) {
            const otherSum = newAmounts.reduce((s, v, i) => (i !== correctionIdx ? s + v : s), 0);
            newAmounts[correctionIdx] = Number((totalMediaPlanBudget - otherSum).toFixed(2));
          }
          setAmountCents(newAmounts);
        } else {
          const newPercentages = newValues.map((v, i) =>
            lockedIndices.has(i) && i !== index
              ? percentages[i]
              : Number(((v / totalMediaPlanBudget) * 100).toFixed(1)),
          );
          const correctionIdx = newPercentages.reduce(
            (last, _, i) => (!lockedIndices.has(i) && i !== index ? i : last),
            -1,
          );
          if (correctionIdx >= 0) {
            const otherSum = newPercentages.reduce((s, v, i) => (i !== correctionIdx ? s + v : s), 0);
            newPercentages[correctionIdx] = Number((100 - otherSum).toFixed(1));
          }
          setPercentages(newPercentages);
        }
      },
      [percentages, amountCents, lockedIndices, totalMediaPlanBudget, segments],
    );

    const handleSliderChange = useCallback(
      (newValue: number, _categoryIndex: number) => {
        handleValueChange(_categoryIndex, newValue, 'percentage');
      },
      [handleValueChange],
    );

    const handleSliderMouseDown = useCallback(
      (e: React.MouseEvent, _categoryIndex: number) => {
        e.stopPropagation(); // Prevent triggering summary item click
        const slider = e.currentTarget;
        const rect = slider.getBoundingClientRect();

        const handleMouseMove = (e: MouseEvent) => {
          const x = e.clientX - rect.left;
          const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100));
          handleSliderChange(percentage, _categoryIndex);
        };

        const handleMouseUp = () => {
          document.removeEventListener('mousemove', handleMouseMove);
          document.removeEventListener('mouseup', handleMouseUp);
        };

        document.addEventListener('mousemove', handleMouseMove);
        document.addEventListener('mouseup', handleMouseUp);
        handleMouseMove(e.nativeEvent as MouseEvent);
      },
      [handleSliderChange],
    );

    const toggleLock = useCallback((index: number, e: React.MouseEvent) => {
      e.stopPropagation(); // stop accordion change on lock/unlock click
      setLockedIndices(prev => {
        const newSet = new Set(prev);
        if (newSet.has(index)) {
          newSet.delete(index);
        } else {
          newSet.add(index);
        }
        return newSet;
      });
    }, []);

    return (
      <CarterDialog
        open
        title="Modify Budget"
        onClose={onCancel}
        icon={<Clock />}
        variant="neutral"
        width="xlg"
        actions={[
          {
            id: 'cancel',
            children: 'Cancel',
            variant: 'secondary',
            onClick: onCancel,
          },
          {
            id: 'confirm',
            children: 'Confirm',
            variant: 'primary',
            disabled: !isDirty,
            onClick: () => onSave(amountCents.map(v => budgetMultiplyByHundred(v))),
          },
        ]}
      >
        <DialogActionsSync isDirty={isDirty} amountCents={amountCents} onSave={onSave} onCancel={onCancel} />
        <div className={styles.range_slider_wrapper}>
          <Callout
            title="Split your budget"
            description="Split your total budget across channels. Drag a channel's handle to change its share, the others rebalance to keep the total."
          />
          <Callout
            title="Lock a channel"
            description="Lock a channel to hold it steady. Channels can't go below their minimum."
          />
          <div className={styles.range_slider_container}>
            {data.map((item, index) => (
              <div
                key={segments[index].key}
                className={styles.range_slider_channel_container}
                style={{ '--hover-color': `${segments[index].color}20` } as React.CSSProperties}
              >
                <div className={styles.slider_header_wrapper}>
                  <div className={styles.slider_header_dot} style={{ backgroundColor: segments[index].color }} />
                  <div className={styles.slider_header_container}>
                    <Typography variant="body-strong" color={carterColors['neutral-800']}>
                      {item.name}
                    </Typography>
                    <Typography variant="body-default" color={carterColors['neutral-500']}>
                      Minimum Budget: ${item.floorBudgetCents}
                    </Typography>
                  </div>
                </div>
                <div className={styles.slider_content_wrapper}>
                  <div className={styles.slider_content_container}>
                    <div
                      className={styles.slider_track}
                      style={{
                        background: `linear-gradient(to right, ${segments[index]?.color || DEFAULT_COLOR} 0%, ${
                          segments[index]?.color || DEFAULT_COLOR
                        } ${(amountCents[index] / totalMediaPlanBudget) * 100 || 0}%, ${
                          segments[index]?.color || DEFAULT_COLOR
                        }20 ${(amountCents[index] / totalMediaPlanBudget) * 100 || 0}%, ${
                          segments[index]?.color || DEFAULT_COLOR
                        }20 100%)`,
                      }}
                      onMouseDown={e => handleSliderMouseDown(e, index)}
                    >
                      <div
                        className={styles.min_marker_wrapper}
                        style={{ left: `${(item.floorBudgetCents / totalMediaPlanBudget) * 100}%` }}
                      >
                        <div className={styles.min_marker_text}>
                          {item.floorBudgetCents !== undefined ? `Min: $${item.floorBudgetCents.toFixed(2)}` : 'Min'}
                        </div>
                        <div className={styles.min_marker_line} />
                      </div>
                    </div>
                  </div>
                  <div className={styles.control_container}>
                    <TextField
                      type="number"
                      value={
                        activeInput?.index === index && activeInput.type === 'percentage'
                          ? activeInput.raw
                          : percentages[index]?.toFixed(2)
                      }
                      onFocus={() =>
                        setActiveInput({ index, type: 'percentage', raw: percentages[index]?.toFixed(2) ?? '' })
                      }
                      onChange={e => {
                        if (activeInput?.index === index && activeInput.type === 'percentage') {
                          setActiveInput({ ...activeInput, raw: e.target.value });
                        }
                      }}
                      onBlur={() => {
                        if (activeInput?.index === index && activeInput.type === 'percentage') {
                          handleValueChange(index, parseFloat(activeInput.raw) || 0, 'percentage');
                          setActiveInput(null);
                        }
                      }}
                      onClick={e => e.stopPropagation()} // Prevent triggering summary item click
                      leadingIcon={<Typography>%</Typography>}
                    />
                    <TextField
                      type="number"
                      value={
                        activeInput?.index === index && activeInput.type === 'amount'
                          ? activeInput.raw
                          : amountCents[index]?.toFixed(2)
                      }
                      onFocus={() =>
                        setActiveInput({ index, type: 'amount', raw: amountCents[index]?.toFixed(2) ?? '' })
                      }
                      onChange={e => {
                        if (activeInput?.index === index && activeInput.type === 'amount') {
                          setActiveInput({ ...activeInput, raw: e.target.value });
                        }
                      }}
                      onBlur={() => {
                        if (activeInput?.index === index && activeInput.type === 'amount') {
                          handleValueChange(index, parseFloat(activeInput.raw) || 0, 'amount');
                          setActiveInput(null);
                        }
                      }}
                      onClick={e => e.stopPropagation()} // Prevent triggering summary item click
                      leadingIcon={<Typography>$</Typography>}
                    />
                    <Button
                      onClick={e => toggleLock(index, e)}
                      variant="secondary"
                      startIcon={
                        lockedIndices.has(index) ? (
                          <LockKeyhole size={20} color={carterColors['brand-600']} />
                        ) : (
                          <LockKeyholeOpen size={20} color={carterColors['neutral-500']} />
                        )
                      }
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </CarterDialog>
    );
  },
);

MediaPlanChartSlider.displayName = 'MediaPlanChartSlider';

export default MediaPlanChartSlider;
