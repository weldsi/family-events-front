import { useRef, useState } from 'react';
import { UK } from '@/locale/uk';

type Props = {
  accept?: string;
  disabled?: boolean;
  onFile: (file: File) => void;
};

export function FileUploadField({
  accept = 'image/jpeg,image/png,image/webp',
  disabled,
  onFile,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const pick = (file: File | undefined) => {
    if (file) onFile(file);
  };

  return (
    <div
      className={`file-upload${dragOver ? ' file-upload--drag' : ''}${disabled ? ' file-upload--disabled' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (disabled) return;
        pick(e.dataTransfer.files[0]);
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="file-upload__input"
        disabled={disabled}
        onChange={(e) => {
          pick(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      <p className="file-upload__title">{UK.settings.avatarUpload}</p>
      <p className="file-upload__hint">{UK.settings.avatarHint}</p>
      <button
        type="button"
        className="btn btn--secondary"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        {UK.settings.chooseFile}
      </button>
    </div>
  );
}
