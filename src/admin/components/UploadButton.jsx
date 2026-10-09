import { useRef } from 'react';
import { useAdmin } from '../AdminContext.js';

/** Opens the file chooser and sends the chosen photos to the upload queue. */
export default function UploadButton({ label = 'Upload photos', className = 'adm-btn' }) {
  const { queue } = useAdmin();
  const inputRef = useRef(null);
  return (
    <>
      <button type="button" className={className} onClick={() => inputRef.current.click()}>
        {label}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => {
          queue.add(e.target.files);
          e.target.value = '';
        }}
      />
    </>
  );
}
