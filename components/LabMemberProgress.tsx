'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useMemberAuth } from '@/components/MemberAuthProvider';
import { createClient } from '@/utils/supabase/client';

export type LabType = 'cnc' | 'english';

interface SavedProgress {
  key: string;
  score: number;
  completedIds: string[];
  error: string | null;
}

export interface LabProgressState {
  userId: string | null;
  isLoading: boolean;
  score: number;
  completedIds: string[];
  error: string | null;
  saveCompleted: (completedId: string, score: number) => Promise<boolean>;
}

function toProgressError(error: unknown, action: string) {
  const details = error instanceof Error ? error.message : 'Lỗi không xác định.';
  return `${action}: ${details}`;
}

function normalizeScore(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? Math.max(0, value) : 0;
}

function normalizeCompletedIds(value: unknown): string[] {
  return Array.isArray(value)
    ? [...new Set(value.filter((id): id is string => typeof id === 'string'))]
    : [];
}

export function useLabProgress(labType: LabType, topicId: string): LabProgressState {
  const { user, loading: authLoading, error: authError } = useMemberAuth();
  const key = `${user?.id ?? 'guest'}:${labType}:${topicId}`;
  const [savedProgress, setSavedProgress] = useState<SavedProgress | null>(null);

  useEffect(() => {
    if (authLoading || !user) return;

    let active = true;
    const progressKey = `${user.id}:${labType}:${topicId}`;
    void (async () => {
      try {
        const { data, error } = await createClient()
          .from('lab_progress')
          .select('score, completed_ids')
          .eq('user_id', user.id)
          .eq('lab_type', labType)
          .eq('topic_id', topicId)
          .maybeSingle();
        if (!active) return;
        if (error) {
          setSavedProgress({
            key: progressKey,
            score: 0,
            completedIds: [],
            error: toProgressError(error, 'Không thể tải tiến độ học'),
          });
          return;
        }

        setSavedProgress({
          key: progressKey,
          score: normalizeScore(data?.score),
          completedIds: normalizeCompletedIds(data?.completed_ids),
          error: null,
        });
      } catch (error: unknown) {
        if (!active) return;
        setSavedProgress({
          key: progressKey,
          score: 0,
          completedIds: [],
          error: toProgressError(error, 'Không thể tải tiến độ học'),
        });
      }
    })();

    return () => {
      active = false;
    };
  }, [authLoading, user, labType, topicId]);

  const saveCompleted = useCallback(
    async (completedId: string, score: number) => {
      if (!user || authLoading) return false;

      const progressKey = `${user.id}:${labType}:${topicId}`;
      const supabase = createClient();

      try {
        const { data: existing, error: readError } = await supabase
          .from('lab_progress')
          .select('score, completed_ids')
          .eq('user_id', user.id)
          .eq('lab_type', labType)
          .eq('topic_id', topicId)
          .maybeSingle();

        if (readError) throw readError;

        const completedIds = normalizeCompletedIds(existing?.completed_ids);
        const nextCompletedIds = [...new Set([...completedIds, completedId])];
        const nextScore = Math.max(normalizeScore(existing?.score), normalizeScore(score));
        const { error: saveError } = await supabase.from('lab_progress').upsert(
          {
            user_id: user.id,
            lab_type: labType,
            topic_id: topicId,
            score: nextScore,
            completed_ids: nextCompletedIds,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,lab_type,topic_id' }
        );

        if (saveError) throw saveError;

        setSavedProgress({
          key: progressKey,
          score: nextScore,
          completedIds: nextCompletedIds,
          error: null,
        });
        return true;
      } catch (error) {
        setSavedProgress((previous) => ({
          key: progressKey,
          score: previous?.key === progressKey ? previous.score : 0,
          completedIds: previous?.key === progressKey ? previous.completedIds : [],
          error: toProgressError(error, 'Không thể lưu tiến độ học'),
        }));
        return false;
      }
    },
    [authLoading, user, labType, topicId]
  );

  const currentProgress = savedProgress?.key === key ? savedProgress : null;

  return {
    userId: user?.id ?? null,
    isLoading: authLoading || (!!user && !currentProgress),
    score: currentProgress?.score ?? 0,
    completedIds: currentProgress?.completedIds ?? [],
    error: authError ?? currentProgress?.error ?? null,
    saveCompleted,
  };
}

interface LabMemberProgressProps {
  progress: LabProgressState;
  nextPath: string;
  completedCount: number;
  totalCount: number;
}

export default function LabMemberProgress({
  progress,
  nextPath,
  completedCount,
  totalCount,
}: LabMemberProgressProps) {
  if (!progress.userId) {
    if (progress.isLoading) return null;

    return (
      <aside className="mt-5 rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-3 dark:border-sky-900/70 dark:bg-sky-950/25">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Đăng nhập miễn phí để lưu điểm số, lịch sử luyện tập và tải trọn bộ tài liệu thực hành.
            </p>
            {progress.error && (
              <p role="alert" className="mt-1 text-xs text-rose-700 dark:text-rose-300">
                {progress.error}
              </p>
            )}
          </div>
          <Link
            href={`/login?next=${encodeURIComponent(nextPath)}`}
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-500"
          >
            Đăng nhập / Đăng ký
          </Link>
        </div>
      </aside>
    );
  }

  return (
    <aside className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 dark:border-emerald-900/70 dark:bg-emerald-950/20">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            Đã hoàn thành {completedCount}/{totalCount} {totalCount === 10 ? 'chặng' : 'bài tập'}
          </p>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
            Điểm cao nhất: {progress.isLoading ? 'Đang tải...' : progress.score}
          </p>
        </div>
        <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${totalCount === 0 ? 0 : (completedCount / totalCount) * 100}%` }}
          />
        </div>
      </div>
      {progress.error && (
        <p role="alert" className="mt-2 text-xs text-rose-700 dark:text-rose-300">
          {progress.error}
        </p>
      )}
    </aside>
  );
}
