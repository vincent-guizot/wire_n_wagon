import React from 'react';
import { RouterProvider } from 'react-router-dom';
import { AppProviders } from './providers.jsx';
import router from '../routes/index.jsx';

export default function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
