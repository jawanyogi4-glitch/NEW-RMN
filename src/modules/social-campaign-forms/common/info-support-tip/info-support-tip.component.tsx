import styled from '@emotion/styled';
import { carterColors, Typography } from 'shyftlabs-dsl';

interface IInfoSupportTip {
  tip: string | React.ReactNode;
  borderColor?: string;
  infoBackgroundColor?: string;
}

const Container = styled.div<{ borderColor?: string; infoBackgroundColor?: string }>`
  border-left-color: ${props => props.borderColor || carterColors['green-500']};
  border-left-width: 2px;
  border-left-style: solid;
  background-color: ${props => props.infoBackgroundColor || '#fbfbfb'};
  padding: 16px;
`;

const InfoSupportTip: React.FC<IInfoSupportTip> = ({ tip, borderColor, infoBackgroundColor }) => {
  return (
    <Container borderColor={borderColor} infoBackgroundColor={infoBackgroundColor}>
      <Typography variant="caption-semibold" color={carterColors['text-900']} textAlign="left">
        {tip}
      </Typography>
    </Container>
  );
};

export default InfoSupportTip;
