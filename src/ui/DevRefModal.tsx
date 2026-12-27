import { useEffect, useRef, useState } from 'react';
import { Check, ImagePlus, Upload, X } from 'lucide-react';

interface DevRefModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Dev-only modal for sending reference screenshots from a remote browser (e.g. Mac/phone)
 * straight into `.dev-refs/` via drag & drop, file picker, or Cmd+V paste.
 */
export function DevRefModal({ open, onClose }: DevRefModalProps) {
  const [dragging, setDragging] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [recentFiles, setRecentFiles] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadList = async () => {
    try {
      const res = await fetch('/__dev/list-refs');
      const data = (await res.json()) as { files?: string[] };
      setRecentFiles(data.files ?? []);
    } catch {
      // Ignore
    }
  };

  useEffect(() => {
    if (!open) return;
    void loadList();

    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            void uploadFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [open]);

  if (!open) return null;

  const uploadFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setStatus('Choisis une image (PNG, JPEG, WEBP).');
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('read error'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/__dev/upload-ref', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: file.name || 'capture.png', dataUrl }),
      });
      const out = (await res.json()) as { ok?: boolean; filename?: string; error?: string };
      if (out.ok && out.filename) {
        setStatus(`Envoyé : ${out.filename}`);
        await loadList();
      } else {
        setStatus(out.error ?? 'Échec de l’envoi.');
      }
    } catch {
      setStatus('Erreur réseau lors de l’envoi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label="Outils Dev — Envoyer une image de référence"
      className="absolute inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-[360px] rounded-2xl border-2 border-[#c98a3b] bg-[#1e140e] text-[#fff4de] shadow-2xl overflow-hidden">
        <header className="px-3.5 py-2.5 bg-[#362114] border-b border-[#5c3c24] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-black text-[#ffe082]">
            <ImagePlus className="w-4 h-4" />
            <span>DEV • Envoyer une image</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-7 h-7 rounded-lg bg-black/30 hover:bg-black/50 border border-white/15 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-3.5 space-y-3">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void uploadFile(file);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center space-y-2 transition ${
              dragging
                ? 'border-[#ffe066] bg-[#4a3114]/70'
                : 'border-[#7d583a] bg-[#140d08] hover:border-[#d99b38]'
            }`}
          >
            <Upload className="w-7 h-7 mx-auto text-[#ffd24d]" />
            <div className="text-xs font-black text-[#fff3d6]">
              {busy ? 'Envoi en cours…' : 'Glisse une image ici'}
            </div>
            <div className="text-[10px] font-semibold text-[#c7ae8b]">
              ou clique pour choisir un fichier • ou fais <strong>Cmd+V</strong>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void uploadFile(file);
                e.target.value = '';
              }}
            />
          </div>

          {status && (
            <div className="rounded-lg bg-[#24421a] border border-[#7be362] px-2.5 py-2 text-[11px] font-extrabold text-[#e4ffd6] flex items-center gap-1.5">
              <Check className="w-4 h-4 shrink-0 text-[#8ef578]" />
              <span className="truncate">{status}</span>
            </div>
          )}

          {recentFiles.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-black uppercase tracking-wider text-[#bfa382]">
                Dernières références (.dev-refs)
              </div>
              <div className="max-h-24 overflow-y-auto space-y-1">
                {recentFiles.slice(0, 5).map((f) => (
                  <div
                    key={f}
                    className="text-[10px] font-bold text-[#e6d0b0] bg-black/30 rounded px-2 py-1 truncate"
                  >
                    {f}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
