/** Entry of `/balance.html`: served by `npm run dev` only, never part of the build. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BalancePage } from './BalancePage';
import './balance.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BalancePage />
  </StrictMode>,
);
