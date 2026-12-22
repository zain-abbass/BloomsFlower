import { useId, useRef, useState, type ChangeEvent } from 'react';
import { Link2, Loader2, Trash2, UploadCloud } from 'lucide-react';
import {
  deletePublicAssetByUrl,
  uploadPublicAsset,
  validateImageFile,
  type StorageBucket,
} from '../../services/storageService';
import { isSafeHttpUrl } from '../../utils/formatters';

interface ImageUploaderProps {
  label: string;
  bucket: StorageBucket;
  folder: string;
  values: string[];
  onChange: (nextUrls: string[]) => void;
  multiple?: boolean;
  maxImages?: number;
  helperText?: string;
  allowUrlInput?: boolean;
  onTrackNewUpload?: (url: string) => void;
  onMarkRemovedExisting?: (url: string) => void;
}

export function ImageUploader({
  label,
  bucket,
  folder,
  values,
  onChange,
  multiple = false,
  maxImages = 8,
  helperText = 'JPG, JPEG, PNG, or WebP · Max 5 MB per image.',
  allowUrlInput = true,
  onTrackNewUpload,
  onMarkRemovedExisting,
}: ImageUploaderProps) {
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progressText, setProgressText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [urlDraft, setUrlDraft] = useState('');
  const [sessionUploads, setSessionUploads] = useState<Set<string>>(() => new Set());

  async function handleFileSelect(event: ChangeEvent<HTMLInputElement>) {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    const files = Array.from(fileList);
    setError(null);

    if (multiple && values.length + files.length > maxImages) {
      setError(`You can attach up to ${maxImages} images.`);
      event.target.value = '';
      return;
    }

    for (const file of files) {
      const validationError = validateImageFile(file);
      if (validationError) {
        setError(`${file.name}: ${validationError}`);
        event.target.value = '';
        return;
      }
    }

    setUploading(true);
    const uploadedUrls: string[] = [];
    const total = files.length;

    for (let i = 0; i < total; i += 1) {
      setProgressText(`Uploading ${i + 1} of ${total}…`);
      const res = await uploadPublicAsset(bucket, files[i], folder);
      if (res.error || !res.data) {
        setError(res.error ?? 'Upload failed. Please check your Supabase Storage policies.');
        break;
      }
      uploadedUrls.push(res.data);
      onTrackNewUpload?.(res.data);
    }

    if (uploadedUrls.length > 0) {
      setSessionUploads((prev) => {
        const next = new Set(prev);
        for (const u of uploadedUrls) next.add(u);
        return next;
      });
      if (multiple) {
        onChange([...values, ...uploadedUrls]);
      } else {
        const prevSingle = values[0];
        if (prevSingle && sessionUploads.has(prevSingle)) {
          void deletePublicAssetByUrl(bucket, prevSingle);
        } else if (prevSingle) {
          onMarkRemovedExisting?.(prevSingle);
        }
        onChange([uploadedUrls[uploadedUrls.length - 1]]);
      }
    }

    setUploading(false);
    setProgressText(null);
    event.target.value = '';
  }

  function handleRemove(url: string) {
    setError(null);
    if (sessionUploads.has(url)) {
      void deletePublicAssetByUrl(bucket, url);
      setSessionUploads((prev) => {
        const next = new Set(prev);
        next.delete(url);
        return next;
      });
    } else {
      onMarkRemovedExisting?.(url);
    }
    onChange(values.filter((entry) => entry !== url));
  }

  function handleAddUrl() {
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    if (!isSafeHttpUrl(trimmed)) {
      setError('Enter a valid https:// or http:// image URL.');
      return;
    }
    if (multiple && values.length >= maxImages) {
      setError(`You can attach up to ${maxImages} images.`);
      return;
    }
    setError(null);
    onChange(multiple ? [...values, trimmed] : [trimmed]);
    setUrlDraft('');
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={inputId} className="block text-xs font-medium text-[#292B26]">
          {label}
        </label>
        <span className="text-[11px] text-[#5C5E56]">{helperText}</span>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileInputRef}
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
          multiple={multiple}
          disabled={uploading}
          onChange={handleFileSelect}
          className="sr-only"
        />
        <button
          type="button"
          disabled={uploading || (multiple && values.length >= maxImages)}
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-2 h-10 px-4 text-xs font-medium border border-[#174B38] text-[#174B38] hover:bg-[#174B38] hover:text-[#F7F4EC] disabled:opacity-50 transition-colors"
        >
          {uploading ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <UploadCloud className="w-4 h-4" aria-hidden="true" />
          )}
          <span>
            {uploading
              ? progressText ?? 'Uploading…'
              : multiple
                ? 'Upload Images'
                : values.length > 0
                  ? 'Replace Image'
                  : 'Upload Image'}
          </span>
        </button>

        {allowUrlInput && (
          <div className="flex items-center gap-2 flex-1 min-w-[220px]">
            <div className="relative flex-1">
              <Link2
                className="w-3.5 h-3.5 text-[#5C5E56] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="url"
                value={urlDraft}
                onChange={(e) => setUrlDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddUrl();
                  }
                }}
                placeholder="Or paste https:// image URL"
                className="w-full h-10 pl-8 pr-3 text-xs bg-white border border-[#DEDAD0] text-[#292B26] focus:border-[#174B38] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleAddUrl}
              disabled={!urlDraft.trim()}
              className="h-10 px-3 text-xs font-medium border border-[#DEDAD0] text-[#292B26] hover:bg-[#F7F4EC] disabled:opacity-40 transition-colors whitespace-nowrap"
            >
              Add URL
            </button>
          </div>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs text-[#9E3F3F] bg-[#9E3F3F]/8 border border-[#9E3F3F]/20 px-3 py-2">
          {error}
        </p>
      )}

      {values.length > 0 && (
        <div
          className={
            multiple
              ? 'grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1'
              : 'flex items-start gap-3 pt-1'
          }
        >
          {values.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className={`group relative border border-[#DEDAD0] bg-[#F7F4EC] overflow-hidden ${
                multiple ? 'aspect-square' : 'w-32 h-32 shrink-0'
              }`}
            >
              <img
                src={url}
                alt={`Uploaded preview ${index + 1}`}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-[#292B26]/70 px-2 py-1 flex items-center justify-between gap-2">
                <span className="text-[10px] text-[#F7F4EC] font-mono">
                  {multiple ? (index === 0 ? 'Cover' : `#${index + 1}`) : 'Active'}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemove(url)}
                  aria-label={`Remove image ${index + 1}`}
                  className="p-1 text-[#F7F4EC] hover:text-[#FFD6D6] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
