import { Play, Trash2, Upload, X } from 'lucide-react';
import { ChangeEvent, useState } from 'react';
import { SFX_OPTIONS } from '../data/presets';
import { audioEngine } from '../engine/audioEngine';
import { CustomSfxAsset, SfxId } from '../types/story';

interface SfxModalProps {
  open: boolean;
  customSfx: CustomSfxAsset[];
  onClose: () => void;
  onAddCustomSfx: (asset: CustomSfxAsset) => void;
  onRemoveCustomSfx: (id: string) => void;
}

export function SfxModal({
  open,
  customSfx,
  onClose,
  onAddCustomSfx,
  onRemoveCustomSfx,
}: SfxModalProps) {
  const [keyword, setKeyword] = useState('');
  const [pendingName, setPendingName] = useState('');

  if (!open) return null;

  const handleUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const cleanName = pendingName.trim() || file.name.replace(/\.[^.]+$/, '');
    onAddCustomSfx({
      id: `sfx-${Date.now()}`,
      name: cleanName,
      keyword: keyword.trim() || cleanName.toLowerCase(),
      url,
      fileName: file.name,
    });
    setKeyword('');
    setPendingName('');
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Custom sound effects"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#2e343e] bg-[#1b1f24] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2e343e] px-5 py-4">
          <h2 className="text-base font-semibold text-white">4. Custom SFX</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-neutral-400 hover:bg-[#232830] hover:text-white transition-colors"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[70vh] space-y-5 overflow-y-auto studio-scroll p-5">
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-neutral-400">
              Preview built-in sound effects
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SFX_OPTIONS.filter((s) => s.id !== 'none').map((sfx) => (
                <button
                  key={sfx.id}
                  type="button"
                  onClick={() => audioEngine.playSfx(sfx.id as SfxId)}
                  className="flex items-center justify-between gap-2 rounded-lg border border-[#2e343e] bg-[#14171a] px-3 py-2 text-xs font-medium text-neutral-200 hover:border-[#f5b82e]/70 hover:text-white transition-colors"
                >
                  <span className="truncate">{sfx.label}</span>
                  <Play className="h-3 w-3 text-[#f5b82e] shrink-0" />
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 border-t border-[#2e343e] pt-4">
            <p className="text-xs font-medium text-neutral-400">
              Upload keyword-triggered custom SFX
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={pendingName}
                onChange={(e) => setPendingName(e.target.value)}
                placeholder="Label (e.g. Thunder)"
                className="rounded-lg border border-[#2e343e] bg-[#14171a] px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-[#f5b82e] focus:outline-none"
              />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Trigger word in story"
                className="rounded-lg border border-[#2e343e] bg-[#14171a] px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-[#f5b82e] focus:outline-none"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#3f4754] bg-[#14171a] px-4 py-3 text-sm font-medium text-neutral-200 hover:border-[#f5b82e] hover:text-white transition-colors">
              <Upload className="h-4 w-4" />
              <span>Upload SFX audio file</span>
              <input type="file" accept="audio/*" onChange={handleUpload} className="sr-only" />
            </label>

            {customSfx.length > 0 && (
              <div className="space-y-2 pt-1">
                {customSfx.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#2e343e] bg-[#14171a] px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">{item.name}</p>
                      <p className="text-xs text-neutral-400">
                        Triggers on &ldquo;{item.keyword}&rdquo;
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => audioEngine.playCustomSfxUrl(item.url)}
                        className="rounded-md p-1.5 text-[#f5b82e] hover:bg-[#232830]"
                        aria-label={`Preview ${item.name}`}
                      >
                        <Play className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveCustomSfx(item.id)}
                        className="rounded-md p-1.5 text-neutral-400 hover:bg-[#232830] hover:text-red-400"
                        aria-label={`Delete ${item.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end border-t border-[#2e343e] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#f5b82e] px-4 py-2 text-sm font-semibold text-[#14171a] hover:bg-[#ffca4d] transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
