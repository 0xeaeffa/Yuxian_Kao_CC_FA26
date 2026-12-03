import { render } from 'preact';
import { useEffect } from 'preact/hooks';
import { LocationProvider, Router, Route, useLocation } from 'preact-iso';
import { repoName, getAssignmentPaths } from './utils';

import {
  Landing,
  Week1,
  Week2,
  Week3,
  Week4,
  Week5,
  Week6,
  Week7,
  Week8,
  Week9,
  Week10,
  Week11,
} from './pages';
import { Side } from './components';

import './styles/style.css';
import './styles/layout-style.css';
import './styles/page-style.css';

function NotFound() {
  const { route } = useLocation();
  useEffect(() => {
    // redirect to home, replacing history entry
    route(`/${repoName}`, true);
  }, []);
  return null;
}
function assignmentPathsMap() {
  const assignment = [
    Week1,
    Week2,
    Week3,
    Week4,
    Week5,
    Week6,
    Week7,
    Week8,
    Week9,
    Week10,
    Week11,
  ];
  return assignment.map((a, i) => ({
    component: a,
    path: getAssignmentPaths(assignment.length)[i],
  }));
}

export function App() {
  return (
    <LocationProvider>
      <main>
        <div class='main-base'>
          <Side />
          <div class='main-content'>
            <Router>
              <Route path={`/${repoName}`} component={Landing} />
              {assignmentPathsMap().map((a) => (
                <Route path={a.path} component={a.component} />
              ))}
              <Route default component={NotFound} />
            </Router>
          </div>
        </div>
      </main>
    </LocationProvider>
  );
}

render(<App />, document.getElementById('app') as Element);
