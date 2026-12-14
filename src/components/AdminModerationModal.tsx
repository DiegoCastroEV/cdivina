import { Check, RefreshCw, Shield, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FEELINGS } from '../constants/sanctuaryData';
import type { LetterItem, ModerationReport } from '../types/sanctuary';
import { formatRelativeTimePtBr } from '../utils/sanctuaryLogic';
import {
  adminModerateLetter,
  adminUpdateReportStatus,
  fetchOpenReportsForAdmin,
  fetchPendingLettersForAdmin,
} from '../services/sanctuaryRepository';

interface AdminModerationModalProps {
  open: boolean;
  isAdmin: boolean;
  onClose: () => void;
}

export function AdminModerationModal({
  open,
  isAdmin,
  onClose,
}: AdminModerationModalProps) {
  const [tab, setTab] = useState<'pending' | 'reports'>('pending');
  const [pendingLetters, setPendingLetters] = useState<LetterItem[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    if (!isAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const [pending, openReports] = await Promise.all([
        fetchPendingLettersForAdmin(),
        fetchOpenReportsForAdmin(),
      ]);
      setPendingLetters(pending);
      setReports(openReports);
    } catch {
      setError('Não foi possível carregar a fila de moderação. Verifique suas permissões.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open || !isAdmin) return;
    loadData();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, isAdmin, onClose]);

  if (!open || !isAdmin) return null;

  const handleModerate = async (letterId: string, status: 'approved' | 'rejected') => {
    try {
      await adminModerateLetter(letterId, status, status === 'approved');
      setPendingLetters((prev) => prev.filter((l) => l.id !== letterId));
    } catch {
      setError('Falha ao atualizar status da carta.');
    }
  };

  const handleResolveReport = async (reportId: string, status: 'reviewed' | 'dismissed') => {
    try {
      await adminUpdateReportStatus(reportId, status);
      setReports((prev) => prev.filter((r) => r.id !== reportId));
    } catch {
      setError('Falha ao atualizar denúncia.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-moderation-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111B30]/60 backdrop-blur-sm"
    >
      <div className="sanctuary-paper max-w-3xl w-full max-h-[88vh] rounded-2xl border border-[#18253F]/14 flex flex-col overflow-hidden">
        <div className="px-6 py-5 border-b border-[#18253F]/10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Shield className="w-5 h-5 text-[#B58E4F]" aria-hidden="true" />
            <div>
              <h2 id="admin-moderation-title" className="font-serif text-2xl text-[#18253F]">
                Moderação humana
              </h2>
              <p className="text-xs text-[#5A6070]">
                Acesso autenticado e verificado exclusivamente para administradores
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label="Atualizar fila de moderação"
              onClick={loadData}
              className="p-2 rounded-lg text-[#5A6070] hover:text-[#18253F] hover:bg-[#EDE7DC]/60 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Fechar painel de moderação"
              onClick={onClose}
              className="p-2 rounded-lg text-[#5A6070] hover:text-[#18253F] hover:bg-[#EDE7DC]/60 cursor-pointer"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="px-6 pt-4 flex items-center gap-2 border-b border-[#18253F]/8 pb-3">
          <button
            type="button"
            onClick={() => setTab('pending')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
              tab === 'pending'
                ? 'bg-[#18253F] text-[#FCFBF8]'
                : 'text-[#5A6070] hover:bg-[#EDE7DC]/60'
            }`}
          >
            Cartas pendentes ({pendingLetters.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('reports')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer ${
              tab === 'reports'
                ? 'bg-[#18253F] text-[#FCFBF8]'
                : 'text-[#5A6070] hover:bg-[#EDE7DC]/60'
            }`}
          >
            Denúncias e alertas ({reports.length})
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {error && (
            <p className="p-3.5 rounded-xl bg-[#FAF2F4] text-xs text-[#7A424E]">{error}</p>
          )}

          {loading ? (
            <div className="h-28 rounded-xl bg-[#EDE7DC]/60 animate-pulse" />
          ) : tab === 'pending' ? (
            pendingLetters.length === 0 ? (
              <p className="text-sm text-[#5A6070] py-8 text-center">
                Nenhuma carta aguardando revisão neste momento.
              </p>
            ) : (
              pendingLetters.map((letter) => (
                <div
                  key={letter.id}
                  className="p-5 rounded-xl bg-[#F7F4EE] border border-[#18253F]/10 space-y-3"
                >
                  <div className="flex items-center justify-between text-xs text-[#5A6070]">
                    <span className="font-medium text-[#18253F]">
                      {FEELINGS[letter.feeling].label} · {letter.authorName}
                    </span>
                    <span>{formatRelativeTimePtBr(letter.createdAtMs)}</span>
                  </div>
                  <p className="text-sm text-[#1E2433] whitespace-pre-line">{letter.message}</p>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleModerate(letter.id, 'approved')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#3B5944] text-white text-xs font-medium cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Aprovar para o mural</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerate(letter.id, 'rejected')}
                      className="px-3.5 py-1.5 rounded-lg border border-[#A66A77]/40 text-[#7A424E] text-xs font-medium hover:bg-[#FAF2F4] cursor-pointer"
                    >
                      Rejeitar
                    </button>
                  </div>
                </div>
              ))
            )
          ) : reports.length === 0 ? (
            <p className="text-sm text-[#5A6070] py-8 text-center">
              Nenhuma sinalização aberta neste momento.
            </p>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="p-5 rounded-xl bg-[#F7F4EE] border border-[#18253F]/10 space-y-2.5"
              >
                <div className="flex items-center justify-between text-xs text-[#5A6070]">
                  <span className="font-semibold text-[#7A424E]">
                    {rep.reason} · {rep.targetType === 'letter' ? 'Carta' : 'Acolhimento'}
                  </span>
                  <span>{formatRelativeTimePtBr(rep.createdAtMs)}</span>
                </div>
                <p className="text-xs text-[#5A6070] font-mono">ID: {rep.targetId}</p>
                {rep.details && <p className="text-sm text-[#1E2433]">{rep.details}</p>}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {rep.targetType === 'letter' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await adminModerateLetter(rep.targetId, 'rejected', false);
                        await handleResolveReport(rep.id, 'reviewed');
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#7A424E] text-white text-xs font-medium cursor-pointer"
                    >
                      Rejeitar carta e resolver
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleResolveReport(rep.id, 'reviewed')}
                    className="px-3.5 py-1.5 rounded-lg bg-[#18253F] text-white text-xs font-medium cursor-pointer"
                  >
                    Marcar como revisada
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolveReport(rep.id, 'dismissed')}
                    className="px-3.5 py-1.5 rounded-lg border border-[#18253F]/20 text-xs text-[#5A6070] cursor-pointer"
                  >
                    Arquivar
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
