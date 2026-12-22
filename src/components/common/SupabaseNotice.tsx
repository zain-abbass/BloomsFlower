import { AlertCircle, Database } from 'lucide-react';

interface SupabaseNoticeProps {
  title?: string;
  message: string;
  variant?: 'setup' | 'error';
  className?: string;
}

export function SupabaseNotice({
  title,
  message,
  variant = 'setup',
  className = '',
}: SupabaseNoticeProps) {
  const isError = variant === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`border ${
        isError
          ? 'border-[#B98272]/50 bg-[#FBF6F4] text-[#292B26]'
          : 'border-[#DEDAD0] bg-[#EFECE2]/70 text-[#292B26]'
      } p-5 ${className}`}
    >
      <div className="flex items-start gap-3">
        {isError ? (
          <AlertCircle className="w-5 h-5 shrink-0 text-[#9B6758] mt-0.5" aria-hidden="true" />
        ) : (
          <Database className="w-5 h-5 shrink-0 text-[#174B38] mt-0.5" aria-hidden="true" />
        )}
        <div className="min-w-0 space-y-1">
          {title && <p className="text-sm font-medium text-[#292B26]">{title}</p>}
          <p className="text-sm text-[#5C5E56] leading-relaxed">{message}</p>
        </div>
      </div>
    </div>
  );
}
