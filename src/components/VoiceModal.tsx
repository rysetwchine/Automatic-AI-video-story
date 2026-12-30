import { Loader2, Trash2, Upload, Volume2, X } from 'lucide-react';
import { ChangeEvent, useState } from 'react';
import { VOICE_OPTIONS } from '../data/presets';
import { VoiceAsset, VoiceName } from '../types/story';

interface VoiceModalProps {
  open: boolean;
  storyText: string;
  currentVoice: VoiceAsset | null;
  onClose: () => void;
  onSetVoice: (asset: VoiceAsset | null) => void;
}

function getAudioDuration(url: string): Promise<number> {
  return new Promise((resolve) => {
    const audio = new Audio(url);
    audio.addEventListener('loadedmetadata', () => {
      resolve(Number.isFinite(audio.duration) ? audio.duration : 10);
    });
    audio.addEventListener('error', () => resolve(10));
  });
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export function VoiceModal({
  open,
  storyText,
  currentVoice,
  onClose,
  onSetVoice,
}: VoiceModalProps) {
  const [tab, setTab] = useState<'generate' | 'upload'>('generate');
  const [voice, setVoice] = useState<VoiceName>(currentVoice?.voiceName || 'Puck');
  const [style, setStyle] = useState('Warm, expressive animated storyteller with natural pacing');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleGenerate = async () => {
    if (!storyText.trim()) {
      setError('Paste a story first before generating narration.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/voice/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: storyText,
          voice,
          style,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate narration audio.');
      }
      const blob = base64ToBlob(data.audioBase64, data.mimeType || 'audio/wav');
      const url = URL.createObjectURL(blob);
      const durationSec = await getAudioDuration(url);
      onSetVoice({
        url,
        fileName: `narration-${voice.toLowerCase()}.wav`,
        durationSec,
        source: 'ai',
        voiceName: voice,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate voice audio.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    const url = URL.createObjectURL(file);
    const durationSec = await getAudioDuration(url);
    onSetVoice({
      url,
      fileName: file.name,
      durationSec,
      source: 'upload',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Voice audio"
    >
      <div className="w-full max-w-lg rounded-xl border border-[#2e343e] bg-[#1b1f24] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2e343e] px-5 py-4">
          <h2 className="text-base font-semibold text-white">2. Voice (audio)</h2>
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
          {currentVoice && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[#2e343e] bg-[#14171a] px-3.5 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <Volume2 className="h-4 w-4 text-[#f5b82e] shrink-0" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-white">{currentVoice.fileName}</p>
                  <p className="text-xs text-neutral-400 tabular-nums">
                    {currentVoice.source === 'ai' ? 'Generated narration' : 'Uploaded audio'} ·{' '}
                    {currentVoice.durationSec.toFixed(1)}s
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onSetVoice(null)}
                className="rounded-md p-1.5 text-neutral-400 hover:bg-[#232830] hover:text-red-400 transition-colors"
                aria-label="Remove voice audio"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="flex items-center gap-1 rounded-lg bg-[#14171a] p-1">
            <button
              type="button"
              onClick={() => setTab('generate')}
              className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                tab === 'generate'
                  ? 'bg-[#232830] text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Generate narration
            </button>
            <button
              type="button"
              onClick={() => setTab('upload')}
              className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap ${
                tab === 'upload'
                  ? 'bg-[#232830] text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Upload audio file
            </button>
          </div>

          {tab === 'generate' ? (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {VOICE_OPTIONS.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVoice(v.id)}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      voice === v.id
                        ? 'border-[#f5b82e] bg-[#f5b82e]/10 text-white'
                        : 'border-[#2e343e] bg-[#14171a] text-neutral-300 hover:border-neutral-500'
                    }`}
                  >
                    <div className="text-sm font-semibold">{v.label}</div>
                    <div className="text-xs text-neutral-400">{v.tone}</div>
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="voice-style" className="text-xs font-medium text-neutral-300">
                  Delivery tone
                </label>
                <input
                  id="voice-style"
                  type="text"
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-3 py-2 text-sm text-white placeholder-neutral-500 focus:border-[#f5b82e] focus:outline-none"
                />
              </div>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[#3f4754] bg-[#14171a] px-4 py-10 text-center hover:border-[#f5b82e] transition-colors">
              <Upload className="h-6 w-6 text-neutral-400" />
              <span className="text-sm font-medium text-white">Choose MP3, WAV, M4A, or WebM</span>
              <span className="text-xs text-neutral-400">
                After uploading, click Sync in the sidebar to align captions.
              </span>
              <input
                type="file"
                accept="audio/*"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
          )}

          {error && (
            <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#2e343e] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#2e343e] px-4 py-2 text-sm font-medium text-neutral-300 hover:bg-[#232830] hover:text-white transition-colors"
          >
            Close
          </button>
          {tab === 'generate' && (
            <button
              type="button"
              onClick={handleGenerate}
              disabled={loading}
              className="flex items-center gap-2 rounded-lg bg-[#f5b82e] px-4 py-2 text-sm font-semibold text-[#14171a] hover:bg-[#ffca4d] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Generating voice...' : 'Generate narration'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
