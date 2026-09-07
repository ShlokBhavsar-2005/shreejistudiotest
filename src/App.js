import React from 'react';
import { Routes, Route } from 'react-router-dom';
import './index.css';
import './App.css';
import ScrollToTop from './components/ScrollToTop';
import HomePage from './pages/HomePage';
import CategoryPage from './pages/CategoryPage';
import ServicePage from './pages/ServicePage';

// Disable browser's native scroll restoration to prevent it from
// restoring scroll position on page reload (we handle it ourselves)
if (typeof window !== 'undefined') {
  window.history.scrollRestoration = 'manual';
}

function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/portfolio/:category" element={<CategoryPage />} />
        <Route path="/services/:slug" element={<ServicePage />} />
      </Routes>
    </>
  );
}

export default App;