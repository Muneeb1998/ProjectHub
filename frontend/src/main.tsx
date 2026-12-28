import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { PreferencesProvider } from './lib/preferences';
import { ToastProvider } from './components/ui/toast-provider';
import App from './App';
import './index.css';
ReactDOM.createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <PreferencesProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </PreferencesProvider>
  </BrowserRouter>,
);
