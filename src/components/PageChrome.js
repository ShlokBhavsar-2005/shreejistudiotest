import React from 'react';
import Cursor from './Cursor';
import ScrollProgress from './ScrollProgress';
import Navbar from './Navbar';

/**
 * Shared chrome rendered at the top of every page: film grain overlay
 * (optional), custom cursor, scroll progress bar, and the navbar.
 */
export default function PageChrome({ grain = false }) {
  return (
    <>
      {grain && <div className="grain" />}
      <Cursor />
      <ScrollProgress />
      <Navbar />
    </>
  );
}
