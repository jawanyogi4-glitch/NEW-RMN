import React, { useEffect, useRef, useState } from 'react';
import styled from '@emotion/styled';
import { CheckIcon, ChevronRight } from 'lucide-react';
import { carterColors, Typography } from 'shyftlabs-dsl';

const StepperContainer = styled.div`
  position: relative;
  width: 100%;
`;

// Modified to have controlled start and end points
const VerticalLine = styled.div<{ customHeight: number }>`
  position: absolute;
  top: 18px;
  left: 8px;
  width: 2px;
  background-color: #f2f5f7;
  z-index: 0;
  height: ${props => props.customHeight}px;
`;

const StepsContainer = styled.ol<{ vertical: boolean }>`
  display: flex;
  flex-direction: ${props => (props.vertical ? 'column' : 'row')};
  list-style: none;
  padding: 0;
  margin: 0;
  gap: 36px;
  width: 100%;
  position: relative; /* Creates a stacking context */
  z-index: 1; /* Ensures steps are above the line */
`;

const Step = styled.li<{ vertical: boolean }>`
  display: flex;
  align-items: flex-start;
  ${props => (props.vertical ? 'width: 100%;' : '')}
  position: relative;
`;

const Circle = styled.div<{
  active: boolean;
  completed: boolean;
  inactive: boolean;
}>`
  border-radius: 50%;
  width: 18px;
  height: 18px;
  background-color: ${({ active }) => (active ? carterColors['brand-600'] : carterColors['white'])};
  border: ${({ active, completed }) => (active || completed ? 'none' : `1px solid ${carterColors['brand-600']}`)};
  color: ${({ inactive }) => (inactive ? carterColors['brand-600'] : carterColors.white)};
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 16px;
  z-index: 2; /* Ensure circle appears above the line */
`;

const Separator = styled.span`
  margin: 0 12px;
  color: #d1d5db;
`;

const CompletedCircle = styled.div`
  background: ${carterColors['green-500']};
  border-radius: 50%;
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

interface StepProps {
  component: React.ReactNode;
}

const StepperBreadcrumb: React.FC<{
  activeStep?: number;
  steps?: StepProps[];
  vertical?: boolean;
  activeColor?: string;
  completedColor?: string;
  completedStepColor?: string;
}> = ({ activeStep = 0, steps = [], vertical = false }) => {
  const stepsRef = useRef<(HTMLLIElement | null)[]>([]);
  const [lineHeight, setLineHeight] = useState(0);

  useEffect(() => {
    if (vertical && stepsRef.current.length > 0) {
      const firstStepTop = stepsRef.current[0]?.offsetTop || 0;
      const lastStepTop = stepsRef.current[stepsRef.current.length - 1]?.offsetTop || 0;

      const calculatedHeight = lastStepTop - firstStepTop;
      setLineHeight(calculatedHeight);
    }
  }, [steps, vertical]);
  return (
    <StepperContainer>
      {vertical && <VerticalLine customHeight={lineHeight} />}

      <StepsContainer vertical={vertical}>
        {steps.map((step, index) => (
          <Step
            key={index}
            vertical={vertical}
            ref={el => {
              stepsRef.current[index] = el;
            }}
          >
            <Circle active={index === activeStep} completed={index < activeStep} inactive={index > activeStep}>
              {index < activeStep ? (
                <CompletedCircle>
                  <CheckIcon height={13.5} width={13.5} color={carterColors.white} />
                </CompletedCircle>
              ) : (
                <Typography color={index > activeStep ? carterColors['brand-600'] : carterColors.white} fontSize="sm">
                  {index + 1}
                </Typography>
              )}
            </Circle>

            {step.component}

            {/* Separator for horizontal steppers */}
            {index < steps.length - 1 && !vertical && (
              <Separator>
                <ChevronRight color={carterColors['brand-600']} />
              </Separator>
            )}
          </Step>
        ))}
      </StepsContainer>
    </StepperContainer>
  );
};

export default StepperBreadcrumb;
