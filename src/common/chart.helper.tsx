import { Label, Pie } from 'recharts';
import { carterColors } from 'shyftlabs-dsl';

export const CommonPieNoData = ({ styleClass }: { styleClass: string }) => {
  return (
    <Pie
      cx="50%"
      cy="50%"
      data={[{ name: 'No Data', value: 1 }]}
      innerRadius={40}
      outerRadius={80}
      dataKey="value"
      fill={carterColors['grey-200']}
    >
      <Label value="No Data" position="centerTop" className={styleClass} />
    </Pie>
  );
};
