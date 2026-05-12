/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { CreateView } from './components/CreateView';
import { WatchView } from './components/WatchView';
import { Layout } from './components/Layout';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<CreateView />} />
          <Route path=":id" element={<WatchView />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
