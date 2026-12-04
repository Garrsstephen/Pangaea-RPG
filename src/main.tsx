import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { initPerformanceSettings } from './utils/performanceSettings';
import { ErrorBoundary } from './components/ErrorBoundary';

initPerformanceSettings();

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
