// src/routes/AppRouter.jsx

import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import App from '../App.jsx';

function AppRouter() {
  return (
    <BrowserRouter>
      <App />
    </BrowserRouter>
  );
}

export default AppRouter;