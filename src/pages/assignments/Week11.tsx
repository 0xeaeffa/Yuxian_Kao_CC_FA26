import { PageTitle } from '../../components/layout';
import { Sketch11 } from '../../components';

export const Week11 = () => {
  return (
    <div class='page'>
      <PageTitle
        title='Week-10 & 11'
        subtitle='sketch but like for real this time'
      />
      <div style={{ display: 'grid', width: '100%', placeItems: 'center' }}>
        <Sketch11 />
      </div>
    </div>
  );
};
