import { Check, Music, Upload, X } from 'lucide-react';
import { ChangeEvent } from 'react';
import { MUSIC_PRESETS } from '../data/presets';
import { MusicAsset, MusicPresetId } from '../types/story';

interface MusicModalProps {
  open: boolean;
  music: MusicAsset;
  onClose: () => void;
  onSelectPreset: (presetId: MusicPresetId) => void;
  onUploadMusic: (url: string, fileName: string) => void;
  onClearCustom: () => void;
}

export function MusicModal({
  open,
  music,
  onClose,
  onSelectPreset,
  onUploadMusic,
  onClearCustom,
}: MusicModalProps) {
  if (!open) return null;

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    onUploadMusic(url, file.name);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Background music"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#2e343e] bg-[#1b1f24] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2e343e] px-5 py-4">
          <h2 className="text-base font-semibold text-white">3. Background music</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-neutral-400 hover:bg-[#232830] hover:text-white transition-colors"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {music.customFileName && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#f5b82e]/50 bg-[#f5b82e]/10 px-3.5 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <Music className="h-4 w-4 text-[#f5b82e] shrink-0" />
                <span className="truncate text-sm font-medium text-white">
                  {music.customFileName}
                </span>
              </div>
              <button
                type="button"
                onClick={onClearCustom}
                className="text-xs font-medium text-[#f5b82e] hover:underline shrink-0"
              >
                Use preset
              </button>
            </div>
          )}

          <div className="space-y-1.5">
            <p className="text-xs font-medium text-neutral-400">Built-in soundtrack loops</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {MUSIC_PRESETS.map((preset) => {
                const active = !music.customUrl && music.presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      onSelectPreset(preset.id);
                    }}
                    className={`flex items-start justify-between rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#f5b82e] bg-[#f5b82e]/10 text-white'
                        : 'border-[#2e343e] bg-[#14171a] text-neutral-300 hover:border-neutral-500'
                    }`}
                  >
                    <div>
                      <div className="text-sm font-medium">{preset.label}</div>
                      <div className="text-xs text-neutral-400">{preset.mood}</div>
                    </div>
                    {active && <Check className="h-4 w-4 text-[#f5b82e] shrink-0 mt-0.5" />}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#3f4754] bg-[#14171a] px-4 py-4 text-sm font-medium text-neutral-200 hover:border-[#f5b82e] hover:text-white transition-colors">
            <Upload className="h-4 w-4" />
            <span>Upload custom music (MP3 / WAV)</span>
            <input type="file" accept="audio/*" onChange={handleFile} className="sr-only" />
          </label>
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
