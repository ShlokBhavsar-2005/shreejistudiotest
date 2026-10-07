import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { unsplash } from '../../lib/photo-source.js';
import Lightbox from './Lightbox.jsx';

const photos = ['a', 'b', 'c', 'd'].map((id) => unsplash(id, { alt: `Photo ${id}`, caption: `Caption ${id}` }));

function Harness({ onClose = () => {}, start = 0 }) {
  const [index, setIndex] = useState(start);
  return (
    <div id="root">
      <button type="button">Opener</button>
      <Lightbox photos={photos} index={index} onIndexChange={setIndex} onClose={onClose} label="Wedding" />
    </div>
  );
}

// Slides animate with CSS transitions, which jsdom doesn't run; the timer fallback commits them.
const flushSlide = () => act(() => vi.advanceTimersByTime(500));

describe('Lightbox', () => {
  it('is an accessible modal dialog that takes focus', () => {
    render(<Harness />);
    expect(screen.getByRole('dialog', { name: 'Wedding photo viewer' })).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('button', { name: 'Close photo viewer' })).toHaveFocus();
    expect(document.documentElement).toHaveClass('scroll-locked');
  });

  it('steps through photos with the arrow keys and buttons, wrapping around', () => {
    vi.useFakeTimers();
    render(<Harness />);
    expect(screen.getByText('1 / 4')).toBeInTheDocument();

    fireEvent.keyDown(document, { key: 'ArrowRight' });
    flushSlide();
    expect(screen.getByText('2 / 4')).toBeInTheDocument();
    expect(screen.getByText('Caption b')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Previous photo' }));
    flushSlide();
    fireEvent.keyDown(document, { key: 'ArrowLeft' });
    flushSlide();
    expect(screen.getByText('4 / 4')).toBeInTheDocument();
  });

  it('follows a horizontal swipe, then moves to the next photo', () => {
    vi.useFakeTimers();
    render(<Harness />);
    const track = document.querySelector('.lightbox-track');
    fireEvent.pointerDown(track, { pointerId: 1, button: 0, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(track, { pointerId: 1, clientX: 200, clientY: 205 });
    expect(track.style.transform).toBe('translateX(-100px)');
    fireEvent.pointerUp(track, { pointerId: 1, clientX: 180, clientY: 205 });
    flushSlide();
    expect(screen.getByText('2 / 4')).toBeInTheDocument();
    expect(track.style.transform).toBe('');
  });

  it('ignores mostly-vertical drags', () => {
    render(<Harness />);
    const track = document.querySelector('.lightbox-track');
    fireEvent.pointerDown(track, { pointerId: 2, button: 0, clientX: 300, clientY: 200 });
    fireEvent.pointerMove(track, { pointerId: 2, clientX: 305, clientY: 320 });
    fireEvent.pointerUp(track, { pointerId: 2, clientX: 305, clientY: 330 });
    expect(track.style.transform).toBe('');
    expect(screen.getByText('1 / 4')).toBeInTheDocument();
  });

  it('closes with Escape and releases the page', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    const { unmount } = render(<Harness onClose={onClose} />);
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
    unmount();
    expect(document.documentElement).not.toHaveClass('scroll-locked');
  });

  it('only exposes the visible photo to assistive tech', () => {
    render(<Harness start={1} />);
    const visible = screen.getAllByRole('img', { hidden: false });
    expect(visible.map((img) => img.getAttribute('alt'))).toEqual(['Photo b']);
  });
});
