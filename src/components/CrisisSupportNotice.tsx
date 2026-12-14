import { PhoneCall, ShieldAlert, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { SUPPORT_CONTACTS } from '../constants/sanctuaryData';

interface CrisisSupportNoticeProps {
  open: boolean;
  onClose: () => void;
  fromSubmission?: boolean;
}

export function CrisisSupportNotice({
  open,
  onClose,
  fromSubmission = false,
}: CrisisSupportNoticeProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="crisis-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111B30]/55 backdrop-blur-sm"
    >
      <div className="sanctuary-paper max-w-lg w-full rounded-2xl p-6 sm:p-8 border border-[#18253F]/12 relative">
        <button
          ref={closeRef}
          type="button"
          aria-label="Fechar aviso de apoio"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-lg text-[#5A6070] hover:text-[#18253F] hover:bg-[#EDE7DC]/60 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-3 text-[#7A424E] mb-4">
          <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium tracking-wide">Cuidado imediato</span>
        </div>

        <h2
          id="crisis-dialog-title"
          className="font-serif text-2xl sm:text-3xl text-[#18253F] leading-tight mb-3"
        >
          Você não precisa atravessar um momento de dor aguda sozinho
        </h2>

        <p className="text-sm text-[#5A6070] leading-relaxed mb-4">
          O Conversa Divina é um espaço de acolhimento entre pessoas, mas{' '}
          <strong className="font-semibold text-[#18253F]">
            não substitui atendimento de emergência médica ou psicológica
          </strong>
          . Se você estiver em perigo imediato ou pensando em se machucar, procure ajuda
          especializada agora mesmo.
        </p>

        {fromSubmission && (
          <p className="text-xs text-[#5A6070] leading-relaxed mb-5 p-3.5 rounded-xl bg-[#FAF2F4] border border-[#A66A77]/20">
            Para proteger você, este relato não foi exposto no mural público nem enviado a
            voluntários. Ele ficou reservado para acompanhamento da equipe de moderação.
          </p>
        )}

        <div className="space-y-3 mb-6">
          {SUPPORT_CONTACTS.map((contact) => (
            <div
              key={contact.name}
              className="p-4 rounded-xl bg-[#F7F4EE] border border-[#18253F]/8"
            >
              <div className="flex items-start gap-3">
                <PhoneCall
                  className="w-4 h-4 text-[#18253F] mt-0.5 shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-[#18253F]">{contact.name}</p>
                  <p className="text-sm text-[#7A5B26] font-medium mt-0.5">{contact.channel}</p>
                  <p className="text-xs text-[#5A6070] mt-0.5">{contact.availability}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-[#5A6070] mb-5">
          Estes contatos de apoio são configuráveis para o Brasil e devem ser conferidos conforme
          sua localidade antes da publicação ampla.
        </p>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg bg-[#18253F] text-[#FCFBF8] text-sm font-medium hover:bg-[#223456] transition-colors cursor-pointer"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
}
