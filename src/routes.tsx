import { createBrowserRouter } from 'react-router-dom';
import Login from './features/auth/Login';
import Register from './features/auth/Register';
import SessionsPage from './features/sessions/SessionsPage';
import EditorPage from './features/editor/EditorPage';
import Protected from './components/Protected';
import App from './App';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <Login /> },
      { path: 'login', element: <Login /> },
      { path: 'register', element: <Register /> },
      { path: 'sessions', element: <Protected><SessionsPage/></Protected> },
      { path: 'editor/:sessionId', element: <Protected><EditorPage/></Protected> },
    ]
  }
]);
