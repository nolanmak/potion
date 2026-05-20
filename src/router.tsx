import { createBrowserRouter } from 'react-router-dom';
import RootLayout from '@/layouts/RootLayout';
import HomeRoute from '@/routes/index';
import DocRoute from '@/routes/docs/[id]';
import CollectionRoute from '@/routes/collections/[id]';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: RootLayout,
    children: [
      { index: true, Component: HomeRoute },
      { path: 'd/:id', Component: DocRoute },
      { path: 'c/:id', Component: CollectionRoute },
    ],
  },
]);
