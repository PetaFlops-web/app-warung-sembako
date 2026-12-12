import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fontsource/poppins/400.css';
import '@fontsource/poppins/500.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import './index.css';
import App from './App.tsx';
import { SimulatedAuthProvider } from './contexts/SimulatedAuthContext.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SimulatedAuthProvider>
        <App />
      </SimulatedAuthProvider>
    </BrowserRouter>
  </StrictMode>
);
