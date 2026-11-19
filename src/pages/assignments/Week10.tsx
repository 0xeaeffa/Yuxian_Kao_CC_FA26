import { PageTitle } from '../../components/layout';
import { Sketch10 } from '../../components';

export const Week10 = () => {
  return (
    <div class='page'>
      <PageTitle title='Week-10' subtitle='audio sketch' />
      <div style={{ display: 'grid', width: '100%', placeItems: 'center' }}>
        <Sketch10 />
      </div>
    </div>
  );
};
