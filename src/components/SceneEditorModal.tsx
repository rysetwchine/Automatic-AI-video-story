import { Plus, Trash2, Users, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BACKGROUND_LIST, SFX_OPTIONS } from '../data/presets';
import {
  BackgroundId,
  CAMERA_SHOT_LABELS,
  CAMERA_SHOT_LIST,
  CameraMotion,
  CameraShot,
  CHARACTER_ACTION_LIST,
  CHARACTER_EMOTE_LABELS,
  CHARACTER_EMOTE_LIST,
  CHARACTER_PROP_LIST,
  CharacterAge,
  CharacterAppearance,
  CharacterClothesStyle,
  CharacterDefinition,
  CharacterEmote,
  CharacterExpression,
  CharacterGender,
  CharacterHairStyle,
  CharacterHat,
  CharacterPose,
  CharacterProp,
  getEffectiveBuyerCount,
  isSellingSceneText,
  LineVisualCue,
  LOCATION_TYPE_LABELS,
  LOCATION_TYPE_LIST,
  LocationType,
  SceneMood,
  SfxId,
  shouldShowBuyers,
  StoryProject,
  StoryScene,
  TimeOfDay,
  WeatherCondition,
  WeatherEffect,
} from '../types/story';

interface SceneEditorModalProps {
  open: boolean;
  project: StoryProject;
  activeSceneIndex: number;
  onClose: () => void;
  onUpdateProject: (updater: (prev: StoryProject) => StoryProject) => void;
  onJumpToScene: (index: number) => void;
}

const EXPRESSIONS: CharacterExpression[] = [
  'tired',
  'happy',
  'talking',
  'surprised',
  'sad',
  'determined',
  'sleeping',
];

const POSES: CharacterPose[] = [
  ...CHARACTER_ACTION_LIST,
  'idle',
  'thinking',
  'celebrating',
  'pointing',
];

const PROPS: CharacterProp[] = [...CHARACTER_PROP_LIST];

const CAMERAS: CameraMotion[] = ['zoom_in', 'zoom_out', 'pan_left', 'pan_right', 'static'];
const WEATHERS: WeatherEffect[] = ['leaves', 'fireflies', 'sparkles', 'rain', 'sunbeams', 'none'];
const HATS: CharacterHat[] = ['straw', 'cap', 'none'];
const GENDERS: CharacterGender[] = ['male', 'female'];
const AGES: CharacterAge[] = ['adult', 'child'];
const HAIR_STYLES: CharacterHairStyle[] = [
  'short',
  'long',
  'ponytail',
  'buns',
  'pigtails',
  'bob',
  'curly',
  'spiky',
];
const CLOTHES_STYLES: Array<{ id: CharacterClothesStyle; label: string }> = [
  { id: 'shirt', label: 'Shirt & shorts' },
  { id: 'tunic', label: 'Woven tunic' },
  { id: 'dress', label: 'Dress' },
  { id: 'blouse_skirt', label: 'Blouse & skirt' },
  { id: 'overalls', label: 'Overalls' },
  { id: 'vest', label: 'Shirt & vest' },
];
const LOCATION_TYPES: Array<{ id: LocationType; label: string }> = [
  ...LOCATION_TYPE_LIST.map((id) => ({ id, label: LOCATION_TYPE_LABELS[id] })),
  { id: 'hut_home', label: 'House / Hut (Legacy)' },
  { id: 'meadow', label: 'Meadow / Garden (Legacy)' },
  { id: 'forest', label: 'Forest' },
  { id: 'coastal_beach', label: 'Coastal Beach' },
  { id: 'city_street', label: 'City Street' },
];
const TIMES_OF_DAY: TimeOfDay[] = [
  'dawn',
  'morning',
  'noon',
  'afternoon',
  'sunset',
  'dusk',
  'night',
];
const WEATHER_CONDITIONS: WeatherCondition[] = [
  'sunny',
  'clear',
  'breezy',
  'cloudy',
  'foggy',
  'rainy',
  'stormy',
  'starry',
];
const MOODS: SceneMood[] = [
  'cheerful',
  'peaceful',
  'hopeful',
  'warm',
  'tired',
  'sad',
  'dramatic',
  'mysterious',
  'exciting',
  'magical',
];

export function SceneEditorModal({
  open,
  project,
  activeSceneIndex,
  onClose,
  onUpdateProject,
  onJumpToScene,
}: SceneEditorModalProps) {
  const [selectedIdx, setSelectedIdx] = useState(activeSceneIndex);
  const [selectedCharIdx, setSelectedCharIdx] = useState(0);
  const [tab, setTab] = useState<'scene' | 'cast'>('scene');

  useEffect(() => {
    if (open) {
      setSelectedIdx(activeSceneIndex);
    }
  }, [open, activeSceneIndex]);

  if (!open) return null;

  const safeIdx = Math.min(selectedIdx, Math.max(0, project.scenes.length - 1));
  const scene = project.scenes[safeIdx];
  const safeCharIdx = Math.min(selectedCharIdx, Math.max(0, project.characters.length - 1));
  const activeChar = project.characters[safeCharIdx];

  const updateScene = (patch: Partial<StoryScene>) => {
    onUpdateProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((s, i) => (i === safeIdx ? { ...s, ...patch } : s)),
    }));
  };

  const updateSellingExtras = (patch: Partial<Pick<StoryScene, 'buyersEnabled' | 'buyerCount' | 'saleItem' | 'isSellingScene'>>) => {
    onUpdateProject((prev) => {
      const targetIsSelling =
        prev.scenes[safeIdx] &&
        (Boolean(prev.scenes[safeIdx].isSellingScene) ||
          prev.scenes[safeIdx].buyersEnabled === true ||
          isSellingSceneText(prev.scenes[safeIdx]));
      if (!targetIsSelling) {
        return {
          ...prev,
          scenes: prev.scenes.map((s, i) => (i === safeIdx ? { ...s, ...patch } : s)),
        };
      }
      // Keep contiguous selling sequence consistent so changing buyer count or turning off applies immediately
      let start = safeIdx;
      let end = safeIdx;
      const belongsToRun = (sc: StoryScene | undefined) =>
        Boolean(
          sc &&
            (Boolean(sc.isSellingScene) ||
              sc.buyersEnabled === true ||
              (sc.buyersEnabled !== false && isSellingSceneText(sc)))
        );
      while (start > 0 && belongsToRun(prev.scenes[start - 1])) start--;
      while (end < prev.scenes.length - 1 && belongsToRun(prev.scenes[end + 1])) end++;

      return {
        ...prev,
        scenes: prev.scenes.map((s, i) => (i >= start && i <= end ? { ...s, ...patch } : s)),
      };
    });
  };

  const updateChunkCue = (chunkIdx: number, patch: Partial<LineVisualCue>) => {
    if (!scene?.captionChunks) return;
    const nextChunks = scene.captionChunks.map((ch, idx) => {
      if (idx !== chunkIdx) return ch;
      const baseCue: LineVisualCue = ch.visualCue || {
        location: scene.location || 'Village path',
        locationType: scene.locationType || 'farm_village',
        timeOfDay: scene.timeOfDay || 'morning',
        weatherCondition: scene.weatherCondition || 'sunny',
        mood: scene.mood || 'peaceful',
        importantObjects: scene.importantObjects || [],
        visibleActions: scene.visibleActions || [],
        expression: scene.expression,
        pose: scene.pose,
        prop: scene.prop,
        emote: scene.emote || 'none',
        isFlashback: Boolean(scene.isFlashback),
        weather: scene.weather,
        sweatDrops: scene.sweatDrops,
        cameraShot: scene.cameraShot || 'medium',
      };
      return {
        ...ch,
        visualCue: {
          ...baseCue,
          ...patch,
        },
      };
    });
    updateScene({
      captionChunks: nextChunks,
      ...(chunkIdx === 0 && patch.cameraShot ? { cameraShot: patch.cameraShot } : {}),
    });
  };

  const updateChunkShot = (chunkIdx: number, cameraShot: CameraShot, focusObject?: string) => {
    updateChunkCue(chunkIdx, {
      cameraShot,
      ...(focusObject !== undefined ? { focusObject } : {}),
    });
  };

  const getSceneAppearances = (s: StoryScene): CharacterAppearance[] => {
    if (Array.isArray(s.characterAppearances) && s.characterAppearances.length > 0) {
      return s.characterAppearances;
    }
    return [
      {
        characterId: project.characters[0]?.id || 'char-1',
        x: s.characterX ?? 0,
        scale: s.characterScale ?? 1,
        pose: s.pose || 'idle',
        expression: s.expression || 'talking',
        prop: s.prop || 'none',
        isSpeaking: true,
      },
    ];
  };

  const updateAppearance = (appIdx: number, patch: Partial<CharacterAppearance>) => {
    if (!scene) return;
    const list = getSceneAppearances(scene).map((a, i) => (i === appIdx ? { ...a, ...patch } : a));
    const primary = list.find((a) => a.isSpeaking) || list[0];
    updateScene({
      characterAppearances: list,
      ...(primary
        ? { pose: primary.pose, expression: primary.expression, prop: primary.prop }
        : {}),
    });
  };

  const addAppearance = () => {
    if (!scene) return;
    const current = getSceneAppearances(scene);
    if (current.length >= 5) return;
    const unused =
      project.characters.find((c) => !current.some((a) => a.characterId === c.id)) ||
      project.characters[0];
    if (!unused) return;
    const offsets = [0, 0.22, -0.22, 0.32, -0.32];
    const next: CharacterAppearance = {
      characterId: unused.id,
      x: offsets[current.length] ?? 0.22,
      scale: 1,
      pose: 'idle',
      expression: 'happy',
      prop: 'none',
      isSpeaking: false,
    };
    updateScene({ characterAppearances: [...current, next] });
  };

  const removeAppearance = (appIdx: number) => {
    if (!scene) return;
    const current = getSceneAppearances(scene);
    if (current.length <= 1) return;
    const next = current.filter((_, i) => i !== appIdx);
    const primary = next.find((a) => a.isSpeaking) || next[0];
    updateScene({
      characterAppearances: next,
      ...(primary
        ? { pose: primary.pose, expression: primary.expression, prop: primary.prop }
        : {}),
    });
  };

  const updateCharacter = (charId: string, patch: Partial<CharacterDefinition>) => {
    onUpdateProject((prev) => ({
      ...prev,
      characters: prev.characters.map((c) => (c.id === charId ? { ...c, ...patch } : c)),
    }));
  };

  const addCharacter = () => {
    const newId = `char-${Date.now()}`;
    const isEven = project.characters.length % 2 === 1;
    const newChar: CharacterDefinition = {
      id: newId,
      name: isEven ? `Character ${project.characters.length + 1}` : `Child ${project.characters.length + 1}`,
      gender: isEven ? 'female' : 'male',
      age: isEven ? 'adult' : 'child',
      skinTone: '#a8724d',
      hairStyle: isEven ? 'long' : 'spiky',
      hairColor: '#2d1e15',
      clothes: isEven ? 'dress' : 'overalls',
      shirtColor: isEven ? '#d66882' : '#4a8fe7',
      shortsColor: isEven ? '#8a4b60' : '#3a5a8c',
      accessories: isEven ? ['flower'] : ['cap'],
      hasGlasses: false,
      hasFreckles: !isEven,
      hat: isEven ? 'none' : 'cap',
    };
    onUpdateProject((prev) => ({ ...prev, characters: [...prev.characters, newChar] }));
    setSelectedCharIdx(project.characters.length);
  };

  const removeCharacter = (charId: string) => {
    if (project.characters.length <= 1) return;
    onUpdateProject((prev) => {
      const remaining = prev.characters.filter((c) => c.id !== charId);
      const fallbackId = remaining[0].id;
      const scenes = prev.scenes.map((s) => {
        const apps = (s.characterAppearances || []).filter((a) => a.characterId !== charId);
        return {
          ...s,
          characterAppearances:
            apps.length > 0
              ? apps
              : [
                  {
                    characterId: fallbackId,
                    x: 0,
                    scale: 1,
                    pose: s.pose,
                    expression: s.expression,
                    prop: s.prop,
                    isSpeaking: true,
                  },
                ],
        };
      });
      return { ...prev, characters: remaining, scenes };
    });
    setSelectedCharIdx((idx) => Math.max(0, idx - 1));
  };

  const addScene = () => {
    const firstChar = project.characters[0];
    const newScene: StoryScene = {
      id: `scene-${Date.now()}`,
      title: `Scene ${project.scenes.length + 1}`,
      narration: 'New scene narration line.',
      caption: 'new scene',
      captionChunks: [{ text: 'new scene', startSec: 0, endSec: 4 }],
      durationSec: 4,
      background: 'village_farm',
      location: 'Rural village path',
      locationType: 'farm_village',
      timeOfDay: 'morning',
      weatherCondition: 'sunny',
      mood: 'cheerful',
      importantObjects: ['bahay kubo', 'mango tree'],
      expression: 'happy',
      pose: 'waving',
      prop: 'none',
      camera: 'zoom_in',
      weather: 'leaves',
      sfx: 'pop',
      sweatDrops: false,
      characterX: 0,
      characterScale: 1,
      characterAppearances: [
        {
          characterId: firstChar?.id || 'char-1',
          x: 0,
          scale: 1,
          pose: 'waving',
          expression: 'happy',
          prop: 'none',
          isSpeaking: true,
        },
      ],
    };
    onUpdateProject((prev) => ({ ...prev, scenes: [...prev.scenes, newScene] }));
    setSelectedIdx(project.scenes.length);
    onJumpToScene(project.scenes.length);
  };

  const removeScene = (idx: number) => {
    if (project.scenes.length <= 1) return;
    onUpdateProject((prev) => ({
      ...prev,
      scenes: prev.scenes.filter((_, i) => i !== idx),
    }));
    const nextIdx = Math.max(0, idx - 1);
    setSelectedIdx(nextIdx);
    onJumpToScene(nextIdx);
  };

  const sceneAppearances = scene ? getSceneAppearances(scene) : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Edit scenes and cast"
    >
      <div className="w-full max-w-3xl rounded-xl border border-[#2e343e] bg-[#1b1f24] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2e343e] px-5 py-4">
          <div className="flex items-center gap-4">
            <h2 className="text-base font-semibold text-white">Scenes &amp; cast</h2>
            <div className="flex rounded-lg bg-[#14171a] p-0.5">
              <button
                type="button"
                onClick={() => setTab('scene')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  tab === 'scene' ? 'bg-[#232830] text-white' : 'text-neutral-400 hover:text-white'
                }`}
              >
                Scenes ({project.scenes.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('cast')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  tab === 'cast' ? 'bg-[#232830] text-white' : 'text-neutral-400 hover:text-white'
                }`}
              >
                Cast ({project.characters.length})
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-neutral-400 hover:bg-[#232830] hover:text-white transition-colors"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {tab === 'scene' && scene ? (
          <div className="grid max-h-[68vh] grid-cols-1 overflow-y-auto studio-scroll md:grid-cols-[190px_1fr]">
            <div className="border-b border-[#2e343e] p-3 md:border-b-0 md:border-r">
              <div className="space-y-1.5">
                {project.scenes.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedIdx(idx);
                      onJumpToScene(idx);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                      idx === safeIdx
                        ? 'bg-[#f5b82e]/15 text-[#f5b82e] font-semibold'
                        : 'text-neutral-300 hover:bg-[#232830]'
                    }`}
                  >
                    <span className="truncate">
                      {idx + 1}. {s.title}
                    </span>
                    <span className="tabular-nums text-[11px] opacity-75 shrink-0">
                      {s.durationSec.toFixed(1)}s
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={addScene}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#3f4754] py-2 text-xs font-medium text-neutral-300 hover:border-[#f5b82e] hover:text-white transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Add scene
              </button>
            </div>

            <div className="space-y-3.5 p-4">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={scene.title}
                  onChange={(e) => updateScene({ title: e.target.value })}
                  className="flex-1 rounded-lg border border-[#2e343e] bg-[#14171a] px-3 py-1.5 text-sm font-medium text-white focus:border-[#f5b82e] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => removeScene(safeIdx)}
                  disabled={project.scenes.length <= 1}
                  className="rounded-lg border border-[#2e343e] p-2 text-neutral-400 hover:text-red-400 disabled:opacity-30"
                  aria-label="Delete scene"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-neutral-400">Caption text</label>
                <input
                  type="text"
                  value={scene.caption}
                  onChange={(e) =>
                    updateScene({
                      caption: e.target.value,
                      captionChunks: [
                        { text: e.target.value, startSec: 0, endSec: scene.durationSec },
                      ],
                    })
                  }
                  className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-3 py-1.5 text-sm text-white focus:border-[#f5b82e] focus:outline-none"
                />
              </div>

              <div className="space-y-2.5 rounded-lg border border-[#2e343e] bg-[#161a1e] p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[#f5b82e]">
                    <Users className="h-3.5 w-3.5" />
                    <span>Characters in scene ({sceneAppearances.length})</span>
                  </div>
                  <button
                    type="button"
                    onClick={addAppearance}
                    disabled={sceneAppearances.length >= 5}
                    className="flex items-center gap-1 rounded-md border border-[#3f4754] px-2 py-1 text-[11px] font-medium text-neutral-200 hover:border-[#f5b82e] hover:text-white disabled:opacity-40"
                  >
                    <Plus className="h-3 w-3" />
                    Add character
                  </button>
                </div>

                <div className="space-y-2">
                  {sceneAppearances.map((app, appIdx) => (
                    <div
                      key={`${scene.id}-app-${appIdx}`}
                      className="rounded-lg border border-[#2a313b] bg-[#14171a] p-2.5 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <select
                          value={app.characterId}
                          onChange={(e) =>
                            updateAppearance(appIdx, { characterId: e.target.value })
                          }
                          className="flex-1 rounded-md border border-[#2e343e] bg-[#1b1f24] px-2 py-1 text-xs font-medium text-white focus:border-[#f5b82e] focus:outline-none"
                        >
                          {project.characters.map((ch) => (
                            <option key={ch.id} value={ch.id}>
                              {ch.name} ({ch.gender} {ch.age})
                            </option>
                          ))}
                        </select>
                        <label className="flex items-center gap-1.5 text-[11px] text-neutral-300 whitespace-nowrap">
                          <input
                            type="checkbox"
                            checked={app.isSpeaking}
                            onChange={(e) =>
                              updateAppearance(appIdx, { isSpeaking: e.target.checked })
                            }
                            className="accent-[#f5b82e]"
                          />
                          Speaking
                        </label>
                        <button
                          type="button"
                          onClick={() => removeAppearance(appIdx)}
                          disabled={sceneAppearances.length <= 1}
                          className="rounded p-1 text-neutral-400 hover:text-red-400 disabled:opacity-30"
                          aria-label="Remove character from scene"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <label className="space-y-0.5 text-[10px] text-neutral-400">
                          <span>Pose</span>
                          <select
                            value={app.pose}
                            onChange={(e) =>
                              updateAppearance(appIdx, { pose: e.target.value as CharacterPose })
                            }
                            className="w-full rounded border border-[#2e343e] bg-[#1b1f24] px-1.5 py-1 text-[11px] text-white capitalize focus:border-[#f5b82e] focus:outline-none"
                          >
                            {POSES.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-0.5 text-[10px] text-neutral-400">
                          <span>Expression</span>
                          <select
                            value={app.expression}
                            onChange={(e) =>
                              updateAppearance(appIdx, {
                                expression: e.target.value as CharacterExpression,
                              })
                            }
                            className="w-full rounded border border-[#2e343e] bg-[#1b1f24] px-1.5 py-1 text-[11px] text-white capitalize focus:border-[#f5b82e] focus:outline-none"
                          >
                            {EXPRESSIONS.map((ex) => (
                              <option key={ex} value={ex}>
                                {ex}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-0.5 text-[10px] text-neutral-400">
                          <span>Prop</span>
                          <select
                            value={app.prop}
                            onChange={(e) =>
                              updateAppearance(appIdx, { prop: e.target.value as CharacterProp })
                            }
                            className="w-full rounded border border-[#2e343e] bg-[#1b1f24] px-1.5 py-1 text-[11px] text-white capitalize focus:border-[#f5b82e] focus:outline-none"
                          >
                            {PROPS.map((pr) => (
                              <option key={pr} value={pr}>
                                {pr}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-0.5">
                        <label className="space-y-0.5 text-[10px] text-neutral-400">
                          <span className="flex justify-between">
                            <span>Position X</span>
                            <span className="tabular-nums text-neutral-300">{app.x.toFixed(2)}</span>
                          </span>
                          <input
                            type="range"
                            min={-0.35}
                            max={0.35}
                            step={0.01}
                            value={app.x}
                            onChange={(e) =>
                              updateAppearance(appIdx, { x: Number(e.target.value) })
                            }
                            className="w-full accent-[#f5b82e]"
                          />
                        </label>
                        <label className="space-y-0.5 text-[10px] text-neutral-400">
                          <span className="flex justify-between">
                            <span>Scale</span>
                            <span className="tabular-nums text-neutral-300">{app.scale.toFixed(2)}x</span>
                          </span>
                          <input
                            type="range"
                            min={0.65}
                            max={1.2}
                            step={0.02}
                            value={app.scale}
                            onChange={(e) =>
                              updateAppearance(appIdx, { scale: Number(e.target.value) })
                            }
                            className="w-full accent-[#f5b82e]"
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5 rounded-lg border border-[#2e343e] bg-[#161a1e] p-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-medium text-white cursor-pointer">
                    <input
                      type="checkbox"
                      aria-label="Show buyer extras in this selling scene"
                      checked={shouldShowBuyers(scene)}
                      onChange={(e) => {
                        const enabled = e.target.checked;
                        updateSellingExtras({
                          buyersEnabled: enabled,
                          isSellingScene: enabled ? true : scene.isSellingScene,
                          buyerCount: enabled
                            ? Math.max(1, getEffectiveBuyerCount({ ...scene, buyersEnabled: true }))
                            : scene.buyerCount,
                        });
                      }}
                      className="accent-[#f5b82e]"
                    />
                    <span>Market buyers (extras)</span>
                  </label>
                  <span className="text-[10px] text-neutral-400">
                    Walk up, pay, receive item &amp; leave
                  </span>
                </div>

                {shouldShowBuyers(scene) && (
                  <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                    <div className="space-y-1 text-[10px] text-neutral-400">
                      <span>Number of buyers</span>
                      <div className="flex gap-1.5">
                        {[1, 2, 3].map((count) => {
                          const active = getEffectiveBuyerCount(scene) === count;
                          return (
                            <button
                              key={count}
                              type="button"
                              onClick={() => updateSellingExtras({ buyersEnabled: true, buyerCount: count })}
                              className={`flex-1 rounded-md border px-2 py-1 text-xs font-semibold tabular-nums transition-colors ${
                                active
                                  ? 'border-[#f5b82e] bg-[#f5b82e]/20 text-[#f5b82e]'
                                  : 'border-[#2e343e] bg-[#14171a] text-neutral-300 hover:border-[#f5b82e]/50 hover:text-white'
                              }`}
                            >
                              {count} {count === 1 ? 'buyer' : 'buyers'}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <label className="space-y-1 text-[10px] text-neutral-400">
                      <span>Item sold</span>
                      <input
                        type="text"
                        value={scene.saleItem || ''}
                        onChange={(e) => updateSellingExtras({ saleItem: e.target.value })}
                        placeholder="e.g., mangoes, bread, fish, flowers"
                        className="w-full rounded-md border border-[#2e343e] bg-[#14171a] px-2 py-1 text-xs text-white focus:border-[#f5b82e] focus:outline-none"
                      />
                    </label>
                  </div>
                )}
              </div>

              <div className="space-y-2.5 rounded-lg border border-[#2e343e] bg-[#161a1e] p-3">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#f5b82e]">
                  Scene setting analysis
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="col-span-2 space-y-1 text-xs text-neutral-400">
                    <span>Location description</span>
                    <input
                      type="text"
                      value={scene.location || ''}
                      onChange={(e) => updateScene({ location: e.target.value })}
                      placeholder="e.g., Rainy town market, starry riverbank"
                      className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-1.5 text-xs text-white focus:border-[#f5b82e] focus:outline-none"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-neutral-400">
                    <span>Environment</span>
                    <select
                      value={scene.locationType || 'farm_village'}
                      onChange={(e) =>
                        updateScene({ locationType: e.target.value as LocationType })
                      }
                      className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-1.5 text-xs text-white focus:border-[#f5b82e] focus:outline-none"
                    >
                      {LOCATION_TYPES.map((lt) => (
                        <option key={lt.id} value={lt.id}>
                          {lt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs text-neutral-400">
                    <span>Time of day</span>
                    <select
                      value={scene.timeOfDay || 'morning'}
                      onChange={(e) =>
                        updateScene({ timeOfDay: e.target.value as TimeOfDay })
                      }
                      className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-1.5 text-xs text-white capitalize focus:border-[#f5b82e] focus:outline-none"
                    >
                      {TIMES_OF_DAY.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs text-neutral-400">
                    <span>Weather</span>
                    <select
                      value={scene.weatherCondition || 'sunny'}
                      onChange={(e) =>
                        updateScene({ weatherCondition: e.target.value as WeatherCondition })
                      }
                      className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-1.5 text-xs text-white capitalize focus:border-[#f5b82e] focus:outline-none"
                    >
                      {WEATHER_CONDITIONS.map((w) => (
                        <option key={w} value={w}>
                          {w}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs text-neutral-400">
                    <span>Mood</span>
                    <select
                      value={scene.mood || 'peaceful'}
                      onChange={(e) => updateScene({ mood: e.target.value as SceneMood })}
                      className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-1.5 text-xs text-white capitalize focus:border-[#f5b82e] focus:outline-none"
                    >
                      {MOODS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="col-span-2 space-y-1 text-xs text-neutral-400">
                    <span>Important objects (comma-separated)</span>
                    <input
                      type="text"
                      value={(scene.importantObjects || []).join(', ')}
                      onChange={(e) =>
                        updateScene({
                          importantObjects: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="e.g., boat, campfire, well, treasure box, flowers"
                      className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-1.5 text-xs text-white focus:border-[#f5b82e] focus:outline-none"
                    />
                  </label>
                  <label className="col-span-2 space-y-1 text-xs text-neutral-400">
                    <span>Visible actions (comma-separated)</span>
                    <input
                      type="text"
                      value={(scene.visibleActions || []).join(', ')}
                      onChange={(e) =>
                        updateScene({
                          visibleActions: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="e.g., digging soil, selling mangoes, walking under rain"
                      className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-1.5 text-xs text-white focus:border-[#f5b82e] focus:outline-none"
                    />
                  </label>
                </div>
                {scene.captionChunks && scene.captionChunks.length > 0 && (
                  <div className="space-y-1.5 border-t border-[#262c36] pt-2">
                    <div className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                      Caption line shots, emotes &amp; flashback
                    </div>
                    {scene.captionChunks.map((ch, idx) => (
                      <div
                        key={idx}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#262c36] bg-[#14171a] px-2.5 py-1.5 text-[11px] leading-snug text-neutral-300"
                      >
                        <div className="min-w-0 flex-1">
                          <span className="font-medium text-white">&ldquo;{ch.text}&rdquo;</span>
                          <span className="ml-1.5 tabular-nums text-[10px] text-neutral-500">
                            {ch.startSec.toFixed(1)}–{ch.endSec.toFixed(1)}s
                          </span>
                          {ch.visualCue && (
                            <div className="truncate text-[10px] text-neutral-400">
                              {ch.visualCue.location}, {ch.visualCue.timeOfDay},{' '}
                              {ch.visualCue.weatherCondition}
                              {ch.visualCue.objectTransition && ch.visualCue.objectTransition.type !== 'none' ? (
                                <span className="text-amber-400">
                                  {' '}
                                  · {ch.visualCue.objectTransition.target}:{' '}
                                  {ch.visualCue.objectTransition.fromState || ch.visualCue.objectTransition.type.replaceAll('_', ' ')}
                                  {ch.visualCue.objectTransition.toState
                                    ? ` → ${ch.visualCue.objectTransition.toState}`
                                    : ''}
                                </span>
                              ) : null}
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <select
                            aria-label={`Emote for line ${idx + 1}`}
                            value={ch.visualCue?.emote ?? scene.emote ?? 'none'}
                            onChange={(e) =>
                              updateChunkCue(idx, { emote: e.target.value as CharacterEmote })
                            }
                            className="rounded border border-[#2e343e] bg-[#1b1f24] px-1.5 py-1 text-[11px] text-white focus:border-[#f5b82e] focus:outline-none"
                          >
                            {CHARACTER_EMOTE_LIST.map((em) => (
                              <option key={em} value={em}>
                                {em === 'none' ? 'Emote: None' : CHARACTER_EMOTE_LABELS[em]}
                              </option>
                            ))}
                          </select>
                          <label className="flex items-center gap-1 rounded border border-[#2e343e] bg-[#1b1f24] px-1.5 py-1 text-[10px] text-neutral-300 whitespace-nowrap cursor-pointer">
                            <input
                              type="checkbox"
                              aria-label={`Sepia flashback for line ${idx + 1}`}
                              checked={
                                typeof ch.visualCue?.isFlashback === 'boolean'
                                  ? ch.visualCue.isFlashback
                                  : Boolean(scene.isFlashback)
                              }
                              onChange={(e) =>
                                updateChunkCue(idx, { isFlashback: e.target.checked })
                              }
                              className="accent-amber-500"
                            />
                            Sepia
                          </label>
                          <select
                            aria-label={`Camera shot for line ${idx + 1}`}
                            value={ch.visualCue?.cameraShot || scene.cameraShot || 'medium'}
                            onChange={(e) =>
                              updateChunkShot(idx, e.target.value as CameraShot)
                            }
                            className="rounded border border-[#2e343e] bg-[#1b1f24] px-2 py-1 text-[11px] text-white focus:border-[#f5b82e] focus:outline-none"
                          >
                            {CAMERA_SHOT_LIST.map((shot) => (
                              <option key={shot} value={shot}>
                                {CAMERA_SHOT_LABELS[shot]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Camera shot</span>
                  <select
                    value={scene.cameraShot || 'medium'}
                    onChange={(e) => {
                      const nextShot = e.target.value as CameraShot;
                      updateScene({
                        cameraShot: nextShot,
                        captionChunks: scene.captionChunks?.map((ch) =>
                          ch.visualCue
                            ? { ...ch, visualCue: { ...ch.visualCue, cameraShot: nextShot } }
                            : ch
                        ),
                      });
                    }}
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-2 text-xs text-white focus:border-[#f5b82e] focus:outline-none"
                  >
                    {CAMERA_SHOT_LIST.map((shot) => (
                      <option key={shot} value={shot}>
                        {CAMERA_SHOT_LABELS[shot]}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Focus object (close-up)</span>
                  <input
                    type="text"
                    value={scene.focusObject || ''}
                    onChange={(e) => updateScene({ focusObject: e.target.value })}
                    placeholder="e.g., mango basket, chest"
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-2 text-xs text-white focus:border-[#f5b82e] focus:outline-none"
                  />
                </label>

                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Background</span>
                  <select
                    value={scene.background}
                    onChange={(e) => updateScene({ background: e.target.value as BackgroundId })}
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-2 text-xs text-white focus:border-[#f5b82e] focus:outline-none"
                  >
                    {BACKGROUND_LIST.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Duration (sec)</span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    step={0.1}
                    value={scene.durationSec}
                    onChange={(e) =>
                      updateScene({ durationSec: Math.max(1, Number(e.target.value) || 4) })
                    }
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-2 text-xs text-white tabular-nums focus:border-[#f5b82e] focus:outline-none"
                  />
                </label>

                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Camera motion</span>
                  <select
                    value={scene.camera}
                    onChange={(e) => updateScene({ camera: e.target.value as CameraMotion })}
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-2 text-xs text-white focus:border-[#f5b82e] focus:outline-none"
                  >
                    {CAMERAS.map((x) => (
                      <option key={x} value={x}>
                        {x.replace('_', ' ')}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Atmosphere</span>
                  <select
                    value={scene.weather}
                    onChange={(e) => updateScene({ weather: e.target.value as WeatherEffect })}
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-2 text-xs text-white capitalize focus:border-[#f5b82e] focus:outline-none"
                  >
                    {WEATHERS.map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Sound effect</span>
                  <select
                    value={scene.sfx}
                    onChange={(e) => updateScene({ sfx: e.target.value as SfxId })}
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-2 text-xs text-white focus:border-[#f5b82e] focus:outline-none"
                  >
                    {SFX_OPTIONS.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Scene emote</span>
                  <select
                    value={scene.emote || 'none'}
                    onChange={(e) => {
                      const nextEmote = e.target.value as CharacterEmote;
                      updateScene({
                        emote: nextEmote,
                        captionChunks: scene.captionChunks?.map((ch) =>
                          ch.visualCue
                            ? { ...ch, visualCue: { ...ch.visualCue, emote: nextEmote } }
                            : ch
                        ),
                      });
                    }}
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-2 text-xs text-white focus:border-[#f5b82e] focus:outline-none"
                  >
                    {CHARACTER_EMOTE_LIST.map((em) => (
                      <option key={em} value={em}>
                        {CHARACTER_EMOTE_LABELS[em]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 text-xs text-neutral-300">
                  <input
                    type="checkbox"
                    checked={Boolean(scene.isFlashback)}
                    onChange={(e) => {
                      const nextVal = e.target.checked;
                      updateScene({
                        isFlashback: nextVal,
                        captionChunks: scene.captionChunks?.map((ch) =>
                          ch.visualCue
                            ? { ...ch, visualCue: { ...ch.visualCue, isFlashback: nextVal } }
                            : ch
                        ),
                      });
                    }}
                    className="accent-amber-500"
                  />
                  Sepia flashback (keeps captions and PART badge clear)
                </label>

                <label className="flex items-center gap-2 text-xs text-neutral-300">
                  <input
                    type="checkbox"
                    checked={Boolean(scene.sweatDrops)}
                    onChange={(e) => updateScene({ sweatDrops: e.target.checked })}
                    className="accent-[#f5b82e]"
                  />
                  Show sweat drops on speaking character
                </label>

                <label className="flex items-center gap-2 text-xs text-neutral-300 border-t border-[#262c36] pt-2">
                  <input
                    type="checkbox"
                    checked={Boolean(project.isFinalPart)}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({ ...prev, isFinalPart: e.target.checked }))
                    }
                    className="accent-[#f5b82e]"
                  />
                  Final part (hide &ldquo;ITUTULOY... Abangan ang PART N&rdquo; 3s end card)
                </label>
              </div>
            </div>
          </div>
        ) : activeChar ? (
          <div className="grid max-h-[68vh] grid-cols-1 overflow-y-auto studio-scroll md:grid-cols-[200px_1fr]">
            <div className="border-b border-[#2e343e] p-3 md:border-b-0 md:border-r">
              <div className="space-y-1.5">
                {project.characters.map((ch, idx) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedCharIdx(idx)}
                    className={`flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition-colors ${
                      idx === safeCharIdx
                        ? 'bg-[#f5b82e]/15 text-[#f5b82e]'
                        : 'text-neutral-300 hover:bg-[#232830]'
                    }`}
                  >
                    <span className="truncate text-xs font-semibold">{ch.name}</span>
                    <span className="text-[10px] capitalize opacity-75">
                      {ch.gender} · {ch.age} · {ch.clothes.replace('_', ' & ')}
                    </span>
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={addCharacter}
                className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#3f4754] py-2 text-xs font-medium text-neutral-300 hover:border-[#f5b82e] hover:text-white transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                Add character
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px_auto] items-end">
                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Character name</span>
                  <input
                    type="text"
                    value={activeChar.name}
                    onChange={(e) => updateCharacter(activeChar.id, { name: e.target.value })}
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-3 py-2 text-sm text-white focus:border-[#f5b82e] focus:outline-none"
                  />
                </label>
                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Top video badge</span>
                  <input
                    type="text"
                    value={project.partLabel}
                    onChange={(e) =>
                      onUpdateProject((prev) => ({ ...prev, partLabel: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-3 py-2 text-sm text-white focus:border-[#f5b82e] focus:outline-none"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => removeCharacter(activeChar.id)}
                  disabled={project.characters.length <= 1}
                  className="rounded-lg border border-[#2e343e] p-2.5 text-neutral-400 hover:text-red-400 disabled:opacity-30"
                  aria-label="Delete character"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Gender</span>
                  <select
                    value={activeChar.gender}
                    onChange={(e) =>
                      updateCharacter(activeChar.id, { gender: e.target.value as CharacterGender })
                    }
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-2 text-xs text-white capitalize focus:border-[#f5b82e] focus:outline-none"
                  >
                    {GENDERS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Age</span>
                  <select
                    value={activeChar.age}
                    onChange={(e) =>
                      updateCharacter(activeChar.id, { age: e.target.value as CharacterAge })
                    }
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-2 text-xs text-white capitalize focus:border-[#f5b82e] focus:outline-none"
                  >
                    {AGES.map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Hat</span>
                  <select
                    value={activeChar.hat}
                    onChange={(e) =>
                      updateCharacter(activeChar.id, { hat: e.target.value as CharacterHat })
                    }
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-2 text-xs text-white capitalize focus:border-[#f5b82e] focus:outline-none"
                  >
                    {HATS.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Hair style</span>
                  <select
                    value={activeChar.hairStyle}
                    onChange={(e) => updateCharacter(activeChar.id, { hairStyle: e.target.value })}
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-2 text-xs text-white capitalize focus:border-[#f5b82e] focus:outline-none"
                  >
                    {HAIR_STYLES.map((hs) => (
                      <option key={hs} value={hs}>
                        {hs}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Clothes</span>
                  <select
                    value={activeChar.clothes}
                    onChange={(e) => updateCharacter(activeChar.id, { clothes: e.target.value })}
                    className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-2.5 py-2 text-xs text-white focus:border-[#f5b82e] focus:outline-none"
                  >
                    {CLOTHES_STYLES.map((cs) => (
                      <option key={cs.id} value={cs.id}>
                        {cs.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Hair color</span>
                  <input
                    type="color"
                    value={activeChar.hairColor}
                    onChange={(e) => updateCharacter(activeChar.id, { hairColor: e.target.value })}
                    className="h-9 w-full cursor-pointer rounded border border-[#2e343e] bg-[#14171a] p-1"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <label className="space-y-1 text-xs text-neutral-400">
                  <span>Skin tone</span>
                  <input
                    type="color"
                    value={activeChar.skinTone}
                    onChange={(e) => updateCharacter(activeChar.id, { skinTone: e.target.value })}
                    className="h-9 w-full cursor-pointer rounded border border-[#2e343e] bg-[#14171a] p-1"
                  />
                </label>
                <label className="space-y-1 text-xs text-neutral-400">
                  <span>{activeChar.clothes === 'dress' ? 'Dress' : activeChar.clothes === 'blouse_skirt' ? 'Blouse' : 'Shirt'}</span>
                  <input
                    type="color"
                    value={activeChar.shirtColor}
                    onChange={(e) => updateCharacter(activeChar.id, { shirtColor: e.target.value })}
                    className="h-9 w-full cursor-pointer rounded border border-[#2e343e] bg-[#14171a] p-1"
                  />
                </label>
                <label className="space-y-1 text-xs text-neutral-400">
                  <span>
                    {activeChar.clothes === 'dress'
                      ? 'Sash'
                      : activeChar.clothes === 'blouse_skirt'
                        ? 'Skirt'
                        : activeChar.clothes === 'overalls'
                          ? 'Overalls'
                          : activeChar.clothes === 'vest'
                            ? 'Vest / Shorts'
                            : 'Shorts'}
                  </span>
                  <input
                    type="color"
                    value={activeChar.shortsColor}
                    onChange={(e) =>
                      updateCharacter(activeChar.id, { shortsColor: e.target.value })
                    }
                    className="h-9 w-full cursor-pointer rounded border border-[#2e343e] bg-[#14171a] p-1"
                  />
                </label>
              </div>

              <label className="block space-y-1 text-xs text-neutral-400">
                <span>Accessories (comma-separated: ribbon, bow, flower, necklace, bandana, earrings, glasses)</span>
                <input
                  type="text"
                  value={(activeChar.accessories || []).join(', ')}
                  onChange={(e) => {
                    const list = e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    updateCharacter(activeChar.id, {
                      accessories: list,
                    });
                  }}
                  placeholder="e.g., ribbon, flower, necklace"
                  className="w-full rounded-lg border border-[#2e343e] bg-[#14171a] px-3 py-2 text-xs text-white focus:border-[#f5b82e] focus:outline-none"
                />
              </label>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 text-sm text-neutral-200">
                  <input
                    type="checkbox"
                    checked={activeChar.hasGlasses}
                    onChange={(e) =>
                      updateCharacter(activeChar.id, { hasGlasses: e.target.checked })
                    }
                    className="accent-[#f5b82e]"
                  />
                  Round eyeglasses
                </label>
                <label className="flex items-center gap-2 text-sm text-neutral-200">
                  <input
                    type="checkbox"
                    checked={activeChar.hasFreckles}
                    onChange={(e) =>
                      updateCharacter(activeChar.id, { hasFreckles: e.target.checked })
                    }
                    className="accent-[#f5b82e]"
                  />
                  Rosy freckles
                </label>
              </div>
            </div>
          </div>
        ) : null}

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
