export const injectDisableStyles = (html: string): string => {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const disableCSS = `
    * {
      pointer-events: none !important;
    }
    html, body {
      pointer-events: auto !important;
      overflow: auto !important;
    }
  `;

  const styleTagId = '__disable-pointer-style__';

  // Avoid injecting twice
  if (!doc.getElementById(styleTagId)) {
    const styleEl = doc.createElement('style');
    styleEl.id = styleTagId;
    styleEl.textContent = disableCSS;

    if (doc.head) {
      doc.head.prepend(styleEl);
    } else {
      const head = doc.createElement('head');
      head.appendChild(styleEl);
      doc.documentElement.insertBefore(head, doc.body);
    }
  }

  return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
};

type ValidationResult = {
  dimensions: {
    valid: boolean;
    tooltip: string;
  };
  aspectRatio: {
    valid: boolean;
    tooltip: string;
  };
  calculatedRatio: string;
};

const getGCD = (a: number, b: number): number => {
  return b === 0 ? a : getGCD(b, a % b);
};

export const validateCreativeSize = (
  axb: string | undefined,
  actual: Record<'width' | 'height', string | undefined>,
): ValidationResult => {
  if (!axb || !actual?.width || !actual?.height) {
    return {
      dimensions: {
        valid: false,
        tooltip: 'One or more values are missing',
      },
      aspectRatio: {
        valid: false,
        tooltip: 'One or more values are missing',
      },
      calculatedRatio: 'N/A',
    };
  }

  const [aStr, bStr] = axb.toLowerCase().split('x');
  const expectedWidth = Number(aStr);
  const expectedHeight = Number(bStr);

  const actualWidth = Number(actual?.width);
  const actualHeight = Number(actual?.height);

  const dimensionsValid = expectedWidth === actualWidth && expectedHeight === actualHeight;

  const gcd = getGCD(actualWidth, actualHeight);
  const expectedGCD = getGCD(expectedWidth, expectedHeight);

  const actualRatioFormatted = `${actualWidth / gcd}:${actualHeight / gcd}`;
  const expectedRatioFormatted = `${expectedWidth / expectedGCD}:${expectedHeight / expectedGCD}`;

  const expectedRatio = (expectedWidth / expectedHeight).toFixed(2);
  const actualRatio = (actualWidth / actualHeight).toFixed(2);
  const aspectRatioValid = expectedRatio === actualRatio;

  return {
    dimensions: {
      valid: dimensionsValid,
      tooltip: dimensionsValid
        ? 'Dimensions match the expected size'
        : `The expected dimensions are ${expectedWidth}×${expectedHeight}px, but the uploaded size is ${actualWidth}×${actualHeight}px`,
    },
    aspectRatio: {
      valid: aspectRatioValid,
      tooltip: aspectRatioValid
        ? 'Aspect ratio matches the expected format'
        : `The expected aspect ratio is ${expectedRatioFormatted}, but the uploaded size has an aspect ratio of ${actualRatioFormatted}`,
    },
    calculatedRatio: actualRatioFormatted,
  };
};
