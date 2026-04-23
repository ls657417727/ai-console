import React, { useRef, forwardRef, type HTMLAttributes } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cn } from '@/lib/utils';
import { Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/hooks/use-toast';
import { axiosInstance } from '@/servers/request/request';
import { isArray } from 'lodash-es';
import { getApiBaseURL } from '@/lib/base-ur';

interface UploadButtonProps extends HTMLAttributes<HTMLButtonElement> {
  label?: string;
  accept?: string;
  requestParams?: Record<string, string | number>;
  asChild?: boolean;
}

const UploadButton = forwardRef<HTMLButtonElement, UploadButtonProps>(

  (
    {
      label = 'Import',
      accept,
      requestParams = {},
      className,
      asChild = false,
      ...props
    },
    ref
  ) => {
    const inputRef = useRef<HTMLInputElement>(null);
    const { message } = useToast();
    const { t } = useTranslation();
    const handleClick = () => {
      if (inputRef.current) {
        inputRef.current.click();
      }
    };

    const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      const formData = new FormData();
      Array.from(files).forEach((file) => {
        formData.append('file', file);
      });

      Object.entries(requestParams).forEach(([key, value]) => {
        formData.append(key, String(value));
      });

      try {
        const config = {
          headers: { 'Content-Type': 'multipart/form-data;charset=utf-8' },
        }
        const response = await axiosInstance.post(getApiBaseURL() + '/api/v1/knowledge/upload',
          formData
          , config);
        console.log(typeof response)
        if (isArray(response)) {
          message({
            variant: 'success',
            description: t('uploadSuccess')
          });
        }
      } catch (error: any) {
        message({
          variant: 'error',
          title: t('uploadFailed'),
          description: error
        });

      }

      // Reset input value to allow re-selecting the same file
      e.target.value = '';
    };

    const Comp = asChild ? Slot : 'button';

    return (
      <>
        <Comp
          onClick={handleClick}
          ref={ref}
          className={cn(
            'inline-flex items-center justify-center gap-2 rounded-sm text-sm font-medium transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
            'disabled:opacity-50 disabled:pointer-events-none',
            'bg-primary text-primary-foreground hover:bg-primary/90',
            'h-10 py-2 px-4',
            className
          )}
          {...props}
        >
          <Upload className="w-4 h-4" />
          {label}
        </Comp>
        <input
          type="file"
          // accept={__APP_ENV__.BASE_URL + accept}
          onChange={handleChange}
          ref={inputRef}
          className="hidden"
          multiple // Allow multiple file selection, remove if single file is needed
        />
      </>
    );
  }
);

UploadButton.displayName = 'UploadButton';

export { UploadButton };
