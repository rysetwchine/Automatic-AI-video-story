import { Camera, CloudSun, Loader2, MapPin, Package, Sparkles, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SAMPLE_STORIES } from '../data/presets';
import {
  CAMERA_SHOT_LABELS,
  CHARACTER_EMOTE_LABELS,
  normalizeProject,
  StoryProject,
} from '../types/story';

interface StoryModalProps {
  open: boolean;
  initialText: string;
  initialPartLabel: string;
  onClose: () => void;
  onGenerated: (project: StoryProject) => void;
}

export function StoryModal({
  open,
  initialText,
  initialPartLabel,
  onClose,
  onGenerated,
}: StoryModalProps) {
  const [text, setText] = useState(initialText);
  const [partLabel, setPartLabel] = useState(initialPartLabel);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analyzed, setAnalyzed] = useState<StoryProject | null>(null);

  useEffect(() => {
    if (open) {
      setText(initialText);
      setPartLabel(initialPartLabel);
      setError(null);
      setAnalyzed(null);
    }
  }, [open, initialText, initialPartLabel]);

  if (!open) return null;

  const handleAnalyze = async () => {
    const trimmed = text.trim();
    if (trimmed.length < 10) {
      setError('Please paste at least one short sentence for your story.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/story/storyboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          story: trimmed,
          partLabel: partLabel.trim() || 'PART 1',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not analyze story and create scenes.');
      }
      setAnalyzed(normalizeProject(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!analyzed) return;
    onGenerated(analyzed);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Paste story"
    >
      <div className="w-full max-w-2xl rounded-xl border border-[#2e343e] bg-[#1b1f24] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2e343e] px-5 py-4">
          <h2 className="text-base font-semibold text-white">
            {analyzed ? 'Story analysis & scenes' : '1. Paste story'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-neutral-400 hover:bg-[#232830] hover:text-white transition-colors"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!analyzed ? (
          <div className="space-y-4 p-5">
            <div className="flex items-center gap-3">
              <label htmlFor="part-label" className="text-xs font-medium text-neutral-300 shrink-0">
                Top badge
              </label>
              <input
                id="part-label"
                type="text"
                value={partLabel}
                onChange={(e) => setPartLabel(e.target.value)}
                maxLength={18}
                placeholder="PART 1"
                className="w-36 rounded-lg border border-[#2e343e] bg-[#14171a] px-3 py-1.5 text-sm font-medium text-white placeholder-neutral-500 focus:border-[#f5b82e] focus:outline-none"
              />
              <span className="text-xs text-neutral-400">
                Filipino, English, or Taglish supported
              </span>
            </div>

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={7}
              placeholder="Paste your written story here (Filipino, English, or Taglish)..."
              className="w-full resize-none rounded-lg border border-[#2e343e] bg-[#14171a] p-3.5 text-sm leading-relaxed text-white placeholder-neutral-500 focus:border-[#f5b82e] focus:outline-none"
            />

            <div className="space-y-1.5">
              <p className="text-xs text-neutral-400">Or load a sample story:</p>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_STORIES.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setText(sample.text);
                      setPartLabel(sample.partLabel);
                      setError(null);
                    }}
                    className="rounded-md border border-[#2e343e] bg-[#232830] px-2.5 py-1.5 text-xs font-medium text-neutral-200 hover:border-[#f5b82e]/60 hover:text-white transition-colors whitespace-nowrap"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            {error && (
              <p className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {error}
              </p>
            )}
          </div>
        ) : (
          <div className="max-h-[62vh] space-y-3 overflow-y-auto studio-scroll p-5">
            {analyzed.settingAnalysis && (
              <div className="rounded-lg border border-[#323a46] bg-[#14171a] p-3.5 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-white">{analyzed.title}</span>
                  <span className="text-[11px] font-medium text-[#f5b82e] capitalize">
                    {analyzed.language} · {analyzed.settingAnalysis.regionStyle} · {analyzed.settingAnalysis.overallMood}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-neutral-300">
                  {analyzed.settingAnalysis.worldSummary}
                </p>
                {analyzed.settingAnalysis.storyContextNotes && (
                  <p className="text-[11px] leading-relaxed text-neutral-400">
                    Context: {analyzed.settingAnalysis.storyContextNotes}
                  </p>
                )}
              </div>
            )}

            {analyzed.characters.length > 0 && (
              <div className="rounded-lg border border-[#323a46] bg-[#14171a] p-3.5 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#f5b82e]">
                  <Users className="h-3.5 w-3.5" />
                  <span>Cast ({analyzed.characters.length})</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {analyzed.characters.map((ch) => (
                    <div
                      key={ch.id}
                      className="rounded-md border border-[#2e343e] bg-[#1b1f24] px-2.5 py-1.5 text-[11px] text-neutral-200"
                    >
                      <span className="font-semibold text-white">{ch.name}</span>
                      <span className="text-neutral-400 capitalize">
                        {' '}
                        · {ch.gender} {ch.age} · {ch.hairStyle} hair · {ch.clothes.replace('_', ' & ')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {analyzed.scenes.map((scene, idx) => (
                <div
                  key={scene.id}
                  className="rounded-lg border border-[#2e343e] bg-[#14171a] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-white">
                      {idx + 1}. {scene.title}
                    </div>
                    <span className="text-[11px] tabular-nums text-neutral-400">
                      {scene.durationSec.toFixed(1)}s
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-neutral-300">{scene.narration}</p>

                  <div className="grid grid-cols-1 gap-1.5 pt-0.5 text-[11px] text-neutral-300 sm:grid-cols-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#f5b82e]" />
                      <span className="truncate">
                        <strong className="text-neutral-400 font-medium">Location:</strong>{' '}
                        {scene.location || scene.locationType?.replace('_', ' ') || 'Village'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <CloudSun className="h-3.5 w-3.5 shrink-0 text-[#f5b82e]" />
                      <span className="truncate capitalize">
                        <strong className="text-neutral-400 font-medium">Time / Weather:</strong>{' '}
                        {scene.timeOfDay || 'morning'} · {scene.weatherCondition || scene.weather}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#f5b82e]" />
                      <span className="truncate capitalize">
                        <strong className="text-neutral-400 font-medium">Mood:</strong>{' '}
                        {scene.mood || 'peaceful'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Package className="h-3.5 w-3.5 shrink-0 text-[#f5b82e]" />
                      <span className="truncate">
                        <strong className="text-neutral-400 font-medium">Objects:</strong>{' '}
                        {scene.importantObjects && scene.importantObjects.length > 0
                          ? scene.importantObjects.join(', ')
                          : 'None'}
                      </span>
                    </div>
                  </div>

                  {(scene.cameraShot || (scene.emote && scene.emote !== 'none') || scene.isFlashback) && (
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-neutral-300">
                      {scene.cameraShot && (
                        <div className="flex items-center gap-1.5">
                          <Camera className="h-3.5 w-3.5 shrink-0 text-[#f5b82e]" />
                          <span>
                            <strong className="text-neutral-400 font-medium">Shot:</strong>{' '}
                            {CAMERA_SHOT_LABELS[scene.cameraShot] || scene.cameraShot}
                            {scene.focusObject ? ` (${scene.focusObject})` : ''}
                          </span>
                        </div>
                      )}
                      {scene.emote && scene.emote !== 'none' && (
                        <span className="rounded border border-[#f5b82e]/35 bg-[#f5b82e]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#f5b82e]">
                          Emote: {CHARACTER_EMOTE_LABELS[scene.emote]}
                        </span>
                      )}
                      {scene.isFlashback && (
                        <span className="rounded border border-amber-500/40 bg-amber-900/30 px-1.5 py-0.5 text-[10px] font-medium text-amber-200">
                          Sepia Flashback
                        </span>
                      )}
                      {scene.buyersEnabled && (scene.buyerCount ?? 0) > 0 && (
                        <span className="rounded border border-emerald-500/40 bg-emerald-900/25 px-1.5 py-0.5 text-[10px] font-medium text-emerald-200">
                          {scene.buyerCount} buyer{scene.buyerCount === 1 ? '' : 's'}
                          {scene.saleItem ? ` (${scene.saleItem})` : ''}
                        </span>
                      )}
                    </div>
                  )}

                  {scene.characterAppearances && scene.characterAppearances.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[11px] text-neutral-300">
                      <Users className="h-3.5 w-3.5 shrink-0 text-[#f5b82e]" />
                      {scene.characterAppearances.map((app, aIdx) => {
                        const c = analyzed.characters.find((x) => x.id === app.characterId);
                        return (
                          <span
                            key={`${scene.id}-app-${aIdx}`}
                            className="rounded border border-[#2e343e] bg-[#1b1f24] px-2 py-0.5 text-[10px]"
                          >
                            <strong className="text-white">{c?.name || app.characterId}</strong>{' '}
                            <span className="text-neutral-400 capitalize">
                              ({app.pose}, {app.expression}
                              {app.isSpeaking ? ', speaking' : ''})
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {scene.captionChunks && scene.captionChunks.some((c) => c.visualCue) && (
                    <div className="mt-1 space-y-1.5 border-t border-[#262c36] pt-2">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                        Line-by-line visual beats
                      </div>
                      {scene.captionChunks.map((chunk, cIdx) => {
                        const cue = chunk.visualCue;
                        if (!cue) return null;
                        return (
                          <div
                            key={`${scene.id}-chunk-${cIdx}`}
                            className="rounded-md bg-[#1b1f24] px-2.5 py-1.5 text-[11px] leading-snug"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-white">&ldquo;{chunk.text}&rdquo;</span>
                              <span className="tabular-nums text-[10px] text-neutral-500 shrink-0">
                                {chunk.startSec.toFixed(1)}–{chunk.endSec.toFixed(1)}s
                              </span>
                            </div>
                            <div className="mt-0.5 text-[10px] text-neutral-400">
                              {cue.location} · {cue.timeOfDay} · {cue.weatherCondition} · {cue.mood}
                              {cue.cameraShot ? ` · Shot: ${CAMERA_SHOT_LABELS[cue.cameraShot] || cue.cameraShot}${cue.focusObject ? ` (${cue.focusObject})` : ''}` : ''}
                              {cue.emote && cue.emote !== 'none'
                                ? ` · Emote: ${CHARACTER_EMOTE_LABELS[cue.emote]}`
                                : ''}
                              {cue.isFlashback ? ' · Sepia Flashback' : ''}
                              {cue.mentionsLocation === false && cue.mentionsTime === false
                                ? ' (kept from previous line)'
                                : ''}
                              {cue.visibleActions.length > 0 ? ` · Actions: ${cue.visibleActions.join(', ')}` : ''}
                              {cue.importantObjects.length > 0 ? ` · Objects: ${cue.importantObjects.join(', ')}` : ''}
                            </div>
                            {cue.objectTransition && cue.objectTransition.type !== 'none' && (
                              <div className="mt-0.5 text-[10px] text-amber-400">
                                {cue.objectTransition.target}:{' '}
                                {cue.objectTransition.fromState || cue.objectTransition.type.replaceAll('_', ' ')}
                                {cue.objectTransition.toState ? ` → ${cue.objectTransition.toState}` : ''}
                                {cue.objectTransition.description
                                  ? ` (${cue.objectTransition.description})`
                                  : ''}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 border-t border-[#2e343e] px-5 py-3.5">
          {analyzed ? (
            <>
              <button
                type="button"
                onClick={() => setAnalyzed(null)}
                className="rounded-lg border border-[#2e343e] bg-transparent px-4 py-2 text-sm font-medium text-neutral-300 hover:bg-[#232830] hover:text-white transition-colors whitespace-nowrap"
              >
                Edit story
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="rounded-lg bg-[#f5b82e] px-4 py-2 text-sm font-semibold text-[#14171a] hover:bg-[#ffca4d] transition-colors whitespace-nowrap"
              >
                Apply {analyzed.scenes.length} scenes to video
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[#2e343e] bg-transparent px-4 py-2 text-sm font-medium text-neutral-300 hover:bg-[#232830] hover:text-white transition-colors whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={loading}
                className="flex items-center gap-2 rounded-lg bg-[#f5b82e] px-4 py-2 text-sm font-semibold text-[#14171a] hover:bg-[#ffca4d] disabled:opacity-60 transition-colors whitespace-nowrap"
              >
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                {loading ? 'Analyzing story...' : 'Analyze & create scenes'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
