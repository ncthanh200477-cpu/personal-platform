'use client';

import { useState } from 'react';
import { useMemberAuth } from '@/components/MemberAuthProvider';
import MemberAuthModal from '@/components/MemberAuthModal';

interface MemberDownloadButtonProps {
  href: string;
  label: string;
  className?: string;
}

export default function MemberDownloadButton({
  href,
  label,
  className = '',
}: MemberDownloadButtonProps) {
  const { user, loading } = useMemberAuth();
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const downloadAfterAuthentication = () => {
    setAuthModalOpen(false);
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.download = '';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  if (!href) {
    return (
      <button type="button" disabled className={`${className} disabled:cursor-not-allowed disabled:opacity-50`}>
        {label} · sắp có
      </button>
    );
  }

  return (
    <>
      {user ? (
        <a href={href} download className={className}>
          {label}
        </a>
      ) : (
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          disabled={loading}
          className={`${className} disabled:cursor-wait disabled:opacity-60`}
        >
          {loading ? 'Đang kiểm tra tài khoản...' : label}
        </button>
      )}
      <MemberAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={downloadAfterAuthentication}
        title="Đăng nhập để tải tài liệu"
      />
    </>
  );
}
