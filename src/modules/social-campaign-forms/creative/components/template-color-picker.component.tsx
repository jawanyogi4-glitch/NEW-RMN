import React, { useEffect, useRef, useState } from 'react';
import { Button } from 'shyftlabs-dsl';
import { RotateCcw } from 'lucide-react';
import styles from '../styles/template-color-picker.module.scss';

type TemplateColorPickerProps = {
  label?: string;
  currentColor?: string;
  handleColorChange: (color: string) => void;
  disabled?: boolean;
  defaultColor?: string;
  onReset?: () => void;
};

const TemplateColorPicker: React.FC<TemplateColorPickerProps> = ({
  label,
  currentColor = '#1F2B33',
  handleColorChange,
  disabled = false,
  defaultColor,
  onReset,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>(currentColor);
  const [hexInput, setHexInput] = useState<string>(currentColor.toUpperCase());

  useEffect(() => {
    setSelectedColor(currentColor);
    setHexInput(currentColor.toUpperCase());
  }, [currentColor]);

  const handleColorInputChange = (color: string) => {
    setSelectedColor(color);
    setHexInput(color.toUpperCase());
    handleColorChange(color);
  };

  const handleHexInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setHexInput(value.toUpperCase());
    
    // Validate hex color format
    if (/^#[0-9A-F]{6}$/i.test(value)) {
      setSelectedColor(value);
      handleColorChange(value);
    }
  };

  const handleHexInputBlur = () => {
    // If invalid hex, reset to current color
    if (!/^#[0-9A-F]{6}$/i.test(hexInput)) {
      setHexInput(selectedColor.toUpperCase());
    }
  };

  const handleColorSwatchClick = () => {
    if (!disabled && inputRef.current) {
      inputRef.current.click();
    }
  };

  const handleReset = () => {
    if (defaultColor && onReset) {
      onReset();
    }
  };

  const canReset = defaultColor && defaultColor !== currentColor;

  return (
    <div className={styles.container}>
      {label && <div className={styles.label}>{label}</div>}
      <div className={styles.colorPickerRow}>
        <div
          className={styles.colorSwatch}
          style={{ backgroundColor: selectedColor }}
          onClick={handleColorSwatchClick}
        >
          <input
            type="color"
            ref={inputRef}
            value={selectedColor}
            onChange={(e) => handleColorInputChange(e.target.value)}
            className={styles.colorInput}
            disabled={disabled}
          />
        </div>
        <input
          type="text"
          value={hexInput}
          onChange={handleHexInputChange}
          onBlur={handleHexInputBlur}
          className={styles.hexInput}
          disabled={disabled}
          placeholder="#1F2B33"
        />
      </div>
      {defaultColor && (
        <Button
          variant="text-only"
          size="small"
          label="Reset"
          icon={<RotateCcw size={14} />}
          onClick={handleReset}
          disabled={disabled || !canReset}
          className={styles.resetButton}
        />
      )}
    </div>
  );
};

export default TemplateColorPicker;

