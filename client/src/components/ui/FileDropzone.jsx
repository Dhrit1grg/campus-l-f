import { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';

export function FileDropzone({
  onFiles,
  accept = 'image/png,image/jpeg,image/webp',
  multiple = false,
  label = 'Drop photos here or click to browse',
  hint = 'JPG, PNG, or WebP up to 5 MB'
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  function handleFiles(fileList) {
    const files = Array.from(fileList || []);
    if (files.length) onFiles?.(multiple ? files : [files[0]]);
  }

  return (
    <div
      role="button"
      tabIndex={0}
      className={`ui-dropzone ${dragging ? 'ui-dropzone--active' : ''}`}
      onClick={() => inputRef.current?.click()}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={e => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={e => handleFiles(e.target.files)}
      />
      <div className="stack-xs" style={{ alignItems: 'center' }}>
        <UploadCloud size={24} color="var(--color-primary)" />
        <strong className="text-sm">{label}</strong>
        <span className="text-xs text-subtle">{hint}</span>
      </div>
    </div>
  );
}
