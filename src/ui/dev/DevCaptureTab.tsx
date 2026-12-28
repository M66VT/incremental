import { useEffect, useRef, useState } from 'react';
import { Upload } from 'lucide-react';

interface DevCaptureTabProps {
  onStatus: (status: string | null) => void;
}

/** Sends reference screenshots into `.dev-refs/` (drop, pick or paste). */
export function DevCaptureTab({ onStatus }: DevCaptureTabProps) {
  const [dragging, setDragging] = useState(false);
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

  const uploadFile = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      onStatus('Choisis une image (PNG, JPEG, WEBP).');
      return;
    }
    setBusy(true);
    onStatus(null);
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
        onStatus(`Envoyé : ${out.filename}`);
        await loadList();
      } else {
        onStatus(out.error ?? 'Échec de l’envoi.');
      }
    } catch {
      onStatus('Erreur réseau lors de l’envoi.');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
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
  }, []);

  return (
    <>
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
    </>
  );
}
