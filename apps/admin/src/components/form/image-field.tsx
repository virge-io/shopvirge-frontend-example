'use client';

import { Button } from '@shopvirge-ce/ui/components/button';
import { cn } from '@shopvirge-ce/ui/lib/utils';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useRef, useState } from 'react';
import { toast } from 'sonner';

import { useAdmin } from '@/lib/admin-context';

const ACCEPT = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml';
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Image upload (BF-31): uploads straight to S3-compatible storage with a presigned POST and
 * stores the returned key. Shows a preview through the configured image URL resolver.
 */
export function ImageUpload({
  value,
  onChange,
  label,
  name,
  className,
  aspect = 'square',
}: {
  value: string | null | undefined;
  onChange: (key: string | null) => void;
  label: string;
  /** Used to name the uploaded file, e.g. the product name. */
  name?: string;
  className?: string;
  aspect?: 'square' | 'wide';
}) {
  const t = useTranslations('form');
  const { api, imageUrl } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const [busy, setBusy] = useState(false);

  async function upload(file: File) {
    if (file.size > MAX_BYTES) {
      toast.error(t('imageTooLarge'));
      return;
    }
    setBusy(true);
    try {
      const { key } = await api.images.upload(file, name);
      onChange(key);
    } catch (err) {
      toast.error(t('uploadFailed'), {
        description: err instanceof Error ? err.message : undefined,
      });
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }

  return (
    <div className={cn('space-y-1.5', className)}>
      <span className="text-sm font-medium" id={id}>
        {label}
      </span>
      <div
        className={cn(
          'group bg-muted/30 relative flex items-center justify-center overflow-hidden rounded-lg border border-dashed',
          aspect === 'square' ? 'aspect-square' : 'aspect-[3/1]',
        )}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          const file = e.dataTransfer.files[0];
          if (file) void upload(file);
        }}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- images come from the shop's own image host
          <img src={imageUrl(value, { width: 400 })} alt="" className="size-full object-cover" />
        ) : null}
        {busy ? (
          <Loader2 className="text-muted-foreground absolute size-6 animate-spin" />
        ) : (
          <div
            className={cn(
              'bg-background/70 absolute inset-0 flex items-center justify-center gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100',
              !value && 'bg-transparent opacity-100',
            )}
          >
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => input.current?.click()}
              aria-describedby={id}
            >
              <ImagePlus /> {value ? t('replaceImage') : t('uploadImage')}
            </Button>
            {value ? (
              <Button
                type="button"
                size="icon"
                variant="secondary"
                className="size-8"
                onClick={() => onChange(null)}
                aria-label={t('removeImage')}
              >
                <Trash2 />
              </Button>
            ) : null}
          </div>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
        }}
      />
    </div>
  );
}
