interface ConfirmActionPanelProps {
  prompt?: string;
  cancelLabel?: string;
  confirmLabel: string;
  tone?: 'purple' | 'danger';
  onCancel: () => void;
  onConfirm: () => void;
}

const CONFIRM_STYLES = {
  purple: {
    wrapper: 'bg-[#efe0fa] border border-[#b78bd4] rounded-xl p-2 space-y-2',
    prompt: 'text-[11px] font-extrabold text-[#472959] text-center',
    grid: 'grid grid-cols-2 gap-2',
    cancel:
      'min-h-[38px] rounded-xl border-2 border-[#cbb187] bg-[#fcf5e6] text-[#3a2618] text-xs font-extrabold',
    confirm:
      'min-h-[38px] rounded-xl border-2 border-[#452061] bg-[#7e4da6] text-white text-xs font-black',
  },
  danger: {
    wrapper: '',
    prompt: 'text-[11px] font-extrabold text-[#8f2d26] text-center mb-1.5',
    grid: 'grid grid-cols-2 gap-1.5',
    cancel:
      'min-h-[36px] rounded-lg border-2 border-[#cbb187] bg-[#efe2c8] text-[#3a2618] text-xs font-extrabold',
    confirm:
      'min-h-[36px] rounded-lg border-2 border-[#7a1e18] bg-[#c9382e] text-white text-xs font-black',
  },
} as const;

export function ConfirmActionPanel({
  prompt,
  cancelLabel = 'Annuler',
  confirmLabel,
  tone = 'danger',
  onCancel,
  onConfirm,
}: ConfirmActionPanelProps) {
  const style = CONFIRM_STYLES[tone];

  const buttons = (
    <div className={style.grid}>
      <button type="button" onClick={onCancel} className={style.cancel}>
        {cancelLabel}
      </button>
      <button type="button" onClick={onConfirm} className={style.confirm}>
        {confirmLabel}
      </button>
    </div>
  );

  if (!prompt && !style.wrapper) {
    return buttons;
  }

  return (
    <div className={style.wrapper}>
      {prompt && <div className={style.prompt}>{prompt}</div>}
      {buttons}
    </div>
  );
}
