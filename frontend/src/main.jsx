import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './assets/css/theme.css';
import './assets/css/home.css';
import './assets/css/auth.css';
import './assets/css/product-form.css';
import './assets/css/cart.css';
import './assets/css/orders.css';
import './assets/css/statistics.css';
import './assets/css/staff.css';
import './assets/css/chat.css';
import App from './App';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
