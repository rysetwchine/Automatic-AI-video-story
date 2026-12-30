import { AlertTriangle, Loader2, Pause, Play, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MusicModal } from './components/MusicModal';
import { SceneEditorModal } from './components/SceneEditorModal';
import { SfxModal } from './components/SfxModal';
import { StoryModal } from './components/StoryModal';
import { StudioLogo } from './components/StudioLogo';
import { VoiceModal } from './components/VoiceModal';
import { DEFAULT_PROJECT, MUSIC_PRESETS } from './data/presets';
import { audioEngine } from './engine/audioEngine';
import { auditProjectSupport } from './engine/scenePlanner';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  disposeThreeWorld,
  getActiveSceneAtTime,
  getTotalDuration,
  renderFrame,
} from './engine/sceneRenderer';
import {
  applyReadingTimePacing,
  CustomSfxAsset,
  MusicAsset,
  MusicPresetId,
  normalizeProject,
  StoryProject,
  StoryScene,
  VoiceAsset,
} from './types/story';
import {
  BufferTarget,
  EncodedAudioPacketSource,
  EncodedPacket,
  EncodedVideoPacketSource,
  Mp4OutputFormat,
  Output,
} from 'mediabunny';

function formatTime(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const rem = Math.floor(safe % 60);
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function sliderBackground(value: number): string {
  const pct = Math.max(0, Math.min(100, value * 100));
  return `linear-gradient(to right, #f5b82e 0%, #f5b82e ${pct}%, #49505c ${pct}%, #49505c 100%)`;
}

async function blobUrlToBase64(url: string): Promise<{ base64: string; mimeType: string }> {
  const res = await fetch(url);
  const blob = await res.blob();
  const mimeType = blob.type || 'audio/wav';
  const base64 = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = String(reader.result || '');
      const comma = result.indexOf(',');
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(new Error('Could not read audio file.'));
    reader.readAsDataURL(blob);
  });
  return { base64, mimeType };
}

export default function App() {
  const [project, setProject] = useState<StoryProject>(() => normalizeProject(DEFAULT_PROJECT));
  const [currentTime, setCurrentTime] = useState(2.95);
  const [isPlaying, setIsPlaying] = useState(false);

  const [voice, setVoice] = useState<VoiceAsset | null>(null);
  const [music, setMusic] = useState<MusicAsset>({ presetId: 'morning_acoustic' });
  const [musicVolume, setMusicVolume] = useState(0.62);
  const [sfxVolume, setSfxVolume] = useState(0.5);
  const [customSfx, setCustomSfx] = useState<CustomSfxAsset[]>([]);

  const [storyOpen, setStoryOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);
  const [sfxOpen, setSfxOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [exportWarningOpen, setExportWarningOpen] = useState(false);

  const [isSyncing, setIsSyncing] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastFrameRef = useRef<number>(0);
  const timeRef = useRef<number>(currentTime);
  const projectRef = useRef<StoryProject>(project);
  const lastSfxSceneRef = useRef<number>(-1);
  const customSfxRef = useRef<CustomSfxAsset[]>(customSfx);
  const exportingRef = useRef<boolean>(false);
  const voiceRef = useRef<VoiceAsset | null>(voice);

  const totalDuration = useMemo(() => getTotalDuration(project), [project]);
  const totalDurationRef = useRef<number>(totalDuration);
  const supportWarnings = useMemo(() => auditProjectSupport(project), [project]);

  useEffect(() => {
    projectRef.current = project;
  }, [project]);

  useEffect(() => {
    totalDurationRef.current = totalDuration;
  }, [totalDuration]);

  useEffect(() => {
    timeRef.current = currentTime;
  }, [currentTime]);

  useEffect(() => {
    customSfxRef.current = customSfx;
  }, [customSfx]);

  useEffect(() => {
    voiceRef.current = voice;
    audioEngine.attachVoice(voice?.url || null);
  }, [voice]);

  useEffect(() => {
    audioEngine.setMusicPreset(music.presetId);
    audioEngine.attachCustomMusic(music.customUrl || null);
  }, [music]);

  useEffect(() => {
    audioEngine.setMusicVolume(musicVolume);
  }, [musicVolume]);

  useEffect(() => {
    audioEngine.setSfxVolume(sfxVolume);
  }, [sfxVolume]);

  // Draw initial 3D scene immediately & clean up WebGL resources on unmount
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        renderFrame(ctx, projectRef.current, timeRef.current, 0);
      }
    }
    return () => {
      disposeThreeWorld();
    };
  }, []);

  const activeSceneInfo = useMemo(
    () => getActiveSceneAtTime(project, currentTime),
    [project, currentTime]
  );

  const drawAt = useCallback((t: number, speaking: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const level = audioEngine.getVoiceLevel(speaking, t);
    return renderFrame(ctx, projectRef.current, t, level);
  }, []);

  // Re-draw when project or scrubbed time changes while paused
  useEffect(() => {
    if (!isPlaying && !isExporting) {
      drawAt(currentTime, false);
    }
  }, [project, currentTime, isPlaying, isExporting, drawAt]);

  // Playback animation loop
  useEffect(() => {
    if (!isPlaying) {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (!exportingRef.current) {
        audioEngine.stopPlayback();
      }
      return;
    }

    lastFrameRef.current = performance.now();
    lastSfxSceneRef.current = -1;
    audioEngine.startPlayback(timeRef.current);

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastFrameRef.current) / 1000);
      lastFrameRef.current = now;

      let nextTime = timeRef.current + dt;
      const dur = totalDurationRef.current;
      if (nextTime >= dur) {
        nextTime = dur;
        timeRef.current = nextTime;
        setCurrentTime(nextTime);
        drawAt(nextTime, false);
        setIsPlaying(false);
        return;
      }

      timeRef.current = nextTime;
      setCurrentTime(nextTime);

      const info = drawAt(nextTime, true);
      if (info && info.sceneIndex !== lastSfxSceneRef.current) {
        lastSfxSceneRef.current = info.sceneIndex;
        const delay = Math.max(0, info.scene.sfxDelaySec ?? 0.25);
        window.setTimeout(() => {
          audioEngine.playSfx(
            info.scene.sfx,
            customSfxRef.current,
            `${info.scene.narration} ${info.scene.caption}`
          );
        }, delay * 1000);
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      audioEngine.stopPlayback();
    };
  }, [isPlaying, drawAt]);

  const handleTogglePlay = () => {
    if (isExporting) return;
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (currentTime >= totalDuration - 0.1) {
        timeRef.current = 0;
        setCurrentTime(0);
      }
      setIsPlaying(true);
    }
  };

  const handleScrub = (nextVal: number) => {
    if (isExporting) return;
    const clamped = Math.max(0, Math.min(totalDuration, nextVal));
    timeRef.current = clamped;
    setCurrentTime(clamped);
    if (isPlaying) {
      audioEngine.seek(clamped);
      lastSfxSceneRef.current = -1;
    } else {
      drawAt(clamped, false);
    }
  };

  const handleJumpToScene = (idx: number) => {
    let cursor = 0;
    for (let i = 0; i < idx && i < project.scenes.length; i++) {
      cursor += project.scenes[i].durationSec;
    }
    handleScrub(cursor + 0.05);
  };

  const handleStoryGenerated = (nextProject: StoryProject) => {
    setIsPlaying(false);
    const normalized = normalizeProject(nextProject);
    setProject(voiceRef.current ? normalized : applyReadingTimePacing(normalized));
    timeRef.current = 0;
    setCurrentTime(0);
    setStatusMessage(`Ready · ${nextProject.scenes.length} scenes created.`);
  };

  const handleSetVoice = (asset: VoiceAsset | null) => {
    setVoice(asset);
    if (asset) {
      setStatusMessage(`Voice loaded (${asset.durationSec.toFixed(1)}s). Click Sync to align.`);
    } else {
      setProject((prev) => applyReadingTimePacing(prev));
      setStatusMessage('Voice removed · restored reading-time pacing.');
    }
  };

  const handleSync = async () => {
    if (isSyncing || isExporting) return;

    if (!voice) {
      // Without audio, enforce comfortable reading pace (>= 2.0s or 0.45s/word) & 3.0s shot holds without squeezing
      setIsSyncing(true);
      setStatusMessage('Pacing captions for comfortable reading...');
      setProject((prev) => applyReadingTimePacing(prev));
      window.setTimeout(() => {
        setIsSyncing(false);
        setStatusMessage('Synced captions to reading-time pacing.');
      }, 300);
      return;
    }

    setIsSyncing(true);
    setIsPlaying(false);
    setStatusMessage('Syncing captions, shots & emotes to voice audio...');
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90_000);
    try {
      const { base64, mimeType } = await blobUrlToBase64(voice.url);
      const res = await fetch('/api/voice/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          audioBase64: base64,
          mimeType,
          durationSec: voice.durationSec,
          scenes: project.scenes,
        }),
      });
      const rawText = await res.text();
      let data: { error?: string; segments?: Array<Partial<StoryScene>> } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as typeof data) : {};
      } catch {
        throw new Error(
          res.ok ? 'Server returned an invalid sync response.' : `Sync failed (${res.status}).`
        );
      }
      if (!res.ok) {
        throw new Error(data.error || 'Could not sync voice audio.');
      }

      const segments = Array.isArray(data.segments) ? data.segments : [];
      if (segments.length > 0) {
        setProject((prev) => ({
          ...prev,
          isVoiceSynced: true,
          scenes: prev.scenes.map((scene, idx) => {
            const seg = segments[idx];
            if (!seg) return scene;
            return {
              ...scene,
              narration: seg.narration || scene.narration,
              caption: seg.caption || scene.caption,
              durationSec: Math.max(0.5, Number(seg.durationSec) || scene.durationSec),
              location: seg.location || scene.location,
              locationType: seg.locationType || scene.locationType,
              timeOfDay: seg.timeOfDay || scene.timeOfDay,
              weatherCondition: seg.weatherCondition || scene.weatherCondition,
              mood: seg.mood || scene.mood,
              importantObjects:
                Array.isArray(seg.importantObjects) && seg.importantObjects.length > 0
                  ? seg.importantObjects
                  : scene.importantObjects,
              visibleActions:
                Array.isArray(seg.visibleActions) && seg.visibleActions.length > 0
                  ? seg.visibleActions
                  : scene.visibleActions,
              expression: seg.expression || scene.expression,
              pose: seg.pose || scene.pose,
              prop: seg.prop || scene.prop,
              emote: seg.emote ?? scene.emote,
              isFlashback:
                typeof seg.isFlashback === 'boolean' ? seg.isFlashback : scene.isFlashback,
              cameraShot: seg.cameraShot || scene.cameraShot,
              ...(seg.focusObject ? { focusObject: seg.focusObject } : {}),
              weather: seg.weather || scene.weather,
              sweatDrops:
                typeof seg.sweatDrops === 'boolean' ? seg.sweatDrops : scene.sweatDrops,
              captionChunks:
                Array.isArray(seg.captionChunks) && seg.captionChunks.length > 0
                  ? seg.captionChunks
                  : scene.captionChunks,
            };
          }),
        }));
      }
      timeRef.current = 0;
      setCurrentTime(0);
      setStatusMessage(`Synced to ${voice.fileName} (${voice.durationSec.toFixed(1)}s).`);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setStatusMessage('Sync timed out. Please try again.');
      } else {
        setStatusMessage(err instanceof Error ? err.message : 'Sync failed.');
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsSyncing(false);
    }
  };

  const handleExportMp4 = async () => {
    if (isExporting) return;
    if (typeof VideoEncoder === 'undefined' || typeof AudioEncoder === 'undefined') {
      setStatusMessage('Export failed: WebCodecs is not supported in this browser. Please use Chrome or Edge.');
      return;
    }

    setIsPlaying(false);
    setIsExporting(true);
    exportingRef.current = true;
    setExportProgress(0);
    setStatusMessage('Preparing offline export...');

    const safeSlug =
      project.partLabel
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'part-1';
    const mp4FileName = `${safeSlug}.mp4`;

    try {
      const dur = totalDurationRef.current;
      const totalFrames = Math.ceil(dur * 30);

      const target = new BufferTarget();
      const output = new Output({
        format: new Mp4OutputFormat(),
        target,
      });

      const videoSource = new EncodedVideoPacketSource('avc');
      output.addVideoTrack(videoSource);

      const audioSource = new EncodedAudioPacketSource('aac');
      output.addAudioTrack(audioSource);

      await output.start();

      const videoEncoder = new VideoEncoder({
        output: (chunk, metadata) => {
          videoSource.add(EncodedPacket.fromEncodedChunk(chunk), metadata);
        },
        error: (err) => console.error('VideoEncoder error:', err),
      });

      videoEncoder.configure({
        codec: 'avc1.640028',
        width: 1080,
        height: 1920,
        framerate: 30,
        bitrate: 10_000_000,
        hardwareAcceleration: 'prefer-hardware',
      });

      const audioEncoder = new AudioEncoder({
        output: (chunk, metadata) => {
          audioSource.add(EncodedPacket.fromEncodedChunk(chunk), metadata);
        },
        error: (err) => console.error('AudioEncoder error:', err),
      });

      audioEncoder.configure({
        codec: 'mp4a.40.2',
        sampleRate: 48000,
        numberOfChannels: 2,
        bitrate: 192_000,
      });

      setStatusMessage('Mixing audio offline...');
      const audioBuffer = await audioEngine.renderOfflineAudio(
        dur,
        project,
        voice?.url || null,
        music.presetId,
        music.customUrl || null,
        customSfx
      );

      setStatusMessage('Encoding audio (AAC 48 kHz)...');
      const sampleRate = audioBuffer.sampleRate;
      const numChannels = audioBuffer.numberOfChannels;
      const totalFramesAudio = audioBuffer.length;
      const chunkSize = 2048;
      for (let offset = 0; offset < totalFramesAudio; offset += chunkSize) {
        const framesToProcess = Math.min(chunkSize, totalFramesAudio - offset);
        const timestamp = Math.round((offset / sampleRate) * 1e6);
        const channelData0 = audioBuffer.getChannelData(0);
        const channelData1 = numChannels > 1 ? audioBuffer.getChannelData(1) : channelData0;
        const interleaved = new Float32Array(framesToProcess * numChannels);
        for (let i = 0; i < framesToProcess; i++) {
          interleaved[i * 2] = channelData0[offset + i];
          interleaved[i * 2 + 1] = channelData1[offset + i];
        }
        const audioData = new AudioData({
          format: 'f32',
          sampleRate,
          numberOfFrames: framesToProcess,
          numberOfChannels: numChannels,
          timestamp,
          data: interleaved.buffer,
        });
        audioEncoder.encode(audioData);
        audioData.close();
      }
      await audioEncoder.flush();

      setStatusMessage('Rendering video frames (1080x1920)...');
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = 1080;
      exportCanvas.height = 1920;
      const exportCtx = exportCanvas.getContext('2d')!;
      exportCtx.scale(1.5, 1.5);

      for (let i = 0; i < totalFrames; i++) {
        const t = i / 30;
        const level = audioEngine.getVoiceLevel(true, t);
        renderFrame(exportCtx, project, t, level);

        const frame = new VideoFrame(exportCanvas, {
          timestamp: Math.round((i / 30) * 1e6),
          duration: Math.round((1 / 30) * 1e6),
        });
        videoEncoder.encode(frame, { keyFrame: i % 30 === 0 });
        frame.close();

        if (i % 15 === 0 || i === totalFrames - 1) {
          const pct = Math.round((i / totalFrames) * 100);
          setExportProgress(pct);
          setStatusMessage(`Rendering frame ${i}/${totalFrames} (${pct}%)...`);
        }
      }
      await videoEncoder.flush();

      setStatusMessage('Muxing MP4...');
      await output.finalize();

      const mp4Buffer = target.buffer;
      const blob = mp4Buffer
        ? new Blob([mp4Buffer], { type: 'video/mp4' })
        : new Blob([], { type: 'video/mp4' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = mp4FileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);

      setStatusMessage(`Done! ${mp4FileName} is in your Downloads folder.`);
    } catch (err) {
      console.error('Export error:', err);
      setStatusMessage(
        err instanceof Error ? `Export failed: ${err.message}` : 'Export failed due to unsupported codecs.'
      );
    } finally {
      audioEngine.stopPlayback();
      exportingRef.current = false;
      setIsExporting(false);
    }
  };

  const handleRequestExport = () => {
    if (isExporting) return;
    if (supportWarnings.length > 0) {
      setExportWarningOpen(true);
      return;
    }
    void handleExportMp4();
  };

  const activeMusicLabel = music.customFileName
    ? music.customFileName
    : MUSIC_PRESETS.find((p) => p.id === music.presetId)?.label || 'Morning Acoustic';

  const statusLine =
    statusMessage ||
    `Ready · ${project.scenes.length} scenes · ${totalDuration.toFixed(1)}s`;

  const scrubProgress = totalDuration > 0 ? currentTime / totalDuration : 0;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#14171a] text-[#eef0f3]">
      {/* Studio Header */}
      <header className="flex h-[54px] shrink-0 items-center justify-between border-b border-[#2c323b] bg-[#1b1f24] px-5">
        <StudioLogo />
        <div className="hidden items-center gap-3 text-xs text-neutral-400 sm:flex">
          <span className="truncate max-w-[260px]">{project.title}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{totalDuration.toFixed(1)}s</span>
          <span aria-hidden="true">·</span>
          <span>9:16 HD</span>
        </div>
      </header>

      {/* Main Studio Workspace */}
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* Center Animated Video Stage */}
        <main className="flex min-h-[260px] flex-1 flex-col items-center justify-between gap-3 overflow-hidden bg-[#14171a] px-4 py-4 md:min-h-0 md:gap-4 md:py-5 lg:px-8">
          <div className="flex min-h-0 flex-1 w-full items-center justify-center">
            <div className="relative h-full max-h-full aspect-[9/16] overflow-hidden rounded-md bg-[#0f1215] shadow-[0_18px_50px_rgba(0,0,0,0.65)] ring-1 ring-white/5">
              <canvas
                ref={canvasRef}
                width={CANVAS_WIDTH}
                height={CANVAS_HEIGHT}
                onClick={handleTogglePlay}
                className="h-full w-full cursor-pointer object-contain"
                aria-label="Animated story video preview"
              />
              {isExporting && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-4 pb-4 pt-10 text-center">
                  <div className="text-xs font-semibold text-[#f5b82e] tabular-nums">
                    Exporting {exportProgress}%
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Minimalist Transport Bar matching screenshot */}
          <div className="flex w-full max-w-[600px] shrink-0 items-center gap-4 pb-1">
            <button
              type="button"
              onClick={handleTogglePlay}
              disabled={isExporting}
              className="flex h-[38px] min-w-[92px] items-center justify-center gap-2 rounded-md border border-[#3a414c] bg-[#2a2f37] px-4 text-sm font-semibold text-white hover:bg-[#343a44] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5 fill-current" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Play</span>
                </>
              )}
            </button>

            <div className="flex flex-1 items-center gap-3">
              <input
                type="range"
                min={0}
                max={totalDuration || 1}
                step={0.05}
                value={currentTime}
                onChange={(e) => handleScrub(Number(e.target.value))}
                disabled={isExporting}
                aria-label="Video timeline"
                className="studio-slider w-full"
                style={{ background: sliderBackground(scrubProgress) }}
              />
              <span className="hidden text-xs text-neutral-400 tabular-nums font-mono sm:inline shrink-0">
                {formatTime(currentTime)}
              </span>
            </div>
          </div>
        </main>

        {/* Right Controls Sidebar — Exact 1-2-3-4-Export Workflow */}
        <aside className="flex w-full max-h-[42vh] flex-col border-t border-[#2c323b] bg-[#1b1f24] overflow-y-auto studio-scroll md:h-full md:max-h-none md:w-[290px] md:shrink-0 md:border-l md:border-t-0 lg:w-[310px]">
          {/* 1. Story */}
          <section className="border-b border-[#2c323b] px-5 py-4 space-y-2.5">
            <h2 className="text-[14px] font-bold text-white">1. Story</h2>
            <button
              type="button"
              onClick={() => setStoryOpen(true)}
              className="flex h-[38px] w-full items-center justify-center rounded-md border border-[#3a424d] bg-[#22272f] px-4 text-[13px] font-semibold text-white hover:bg-[#2a313c] hover:border-[#4d5665] transition-colors whitespace-nowrap"
            >
              Paste story
            </button>
          </section>

          {/* 2. Voice */}
          <section className="border-b border-[#2c323b] px-5 py-4 space-y-2.5">
            <h2 className="text-[14px] font-bold text-white">2. Voice</h2>
            <button
              type="button"
              onClick={() => setVoiceOpen(true)}
              className="flex h-[38px] w-full items-center justify-center rounded-md border border-[#3a424d] bg-[#22272f] px-4 text-[13px] font-semibold text-white hover:bg-[#2a313c] hover:border-[#4d5665] transition-colors whitespace-nowrap truncate"
            >
              {voice ? `Voice: ${voice.fileName}` : 'Voice (audio)'}
            </button>
            <button
              type="button"
              onClick={handleSync}
              disabled={isSyncing || isExporting}
              className="flex h-[38px] w-full items-center justify-center gap-2 rounded-md border border-[#3a424d] bg-[#22272f] px-4 text-[13px] font-semibold text-white hover:bg-[#2a313c] hover:border-[#4d5665] disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {isSyncing && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#f5b82e]" />}
              <span>{isSyncing ? 'Syncing...' : 'Sync'}</span>
            </button>
          </section>

          {/* 3. Music */}
          <section className="border-b border-[#2c323b] px-5 py-4 space-y-3">
            <h2 className="text-[14px] font-bold text-white">3. Music</h2>
            <button
              type="button"
              onClick={() => setMusicOpen(true)}
              className="flex h-[38px] w-full items-center justify-center rounded-md border border-[#3a424d] bg-[#22272f] px-4 text-[13px] font-semibold text-white hover:bg-[#2a313c] hover:border-[#4d5665] transition-colors whitespace-nowrap truncate"
              title={activeMusicLabel}
            >
              Background music
            </button>
            <div className="flex items-center gap-3 pt-0.5">
              <label
                htmlFor="music-vol"
                className="w-[92px] shrink-0 text-[12px] text-neutral-400 whitespace-nowrap"
              >
                Music volume
              </label>
              <input
                id="music-vol"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={musicVolume}
                onChange={(e) => setMusicVolume(Number(e.target.value))}
                className="studio-slider flex-1"
                style={{ background: sliderBackground(musicVolume) }}
              />
            </div>
          </section>

          {/* 4. Sound effects */}
          <section className="border-b border-[#2c323b] px-5 py-4 space-y-3">
            <h2 className="text-[14px] font-bold text-white">4. Sound effects</h2>
            <button
              type="button"
              onClick={() => setSfxOpen(true)}
              className="flex h-[38px] w-full items-center justify-center rounded-md border border-[#3a424d] bg-[#22272f] px-4 text-[13px] font-semibold text-white hover:bg-[#2a313c] hover:border-[#4d5665] transition-colors whitespace-nowrap"
            >
              {customSfx.length > 0 ? `Custom SFX (${customSfx.length})` : 'Custom SFX'}
            </button>
            <div className="flex items-center gap-3 pt-0.5">
              <label
                htmlFor="sfx-vol"
                className="w-[92px] shrink-0 text-[12px] text-neutral-400 whitespace-nowrap"
              >
                SFX volume
              </label>
              <input
                id="sfx-vol"
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={sfxVolume}
                onChange={(e) => setSfxVolume(Number(e.target.value))}
                className="studio-slider flex-1"
                style={{ background: sliderBackground(sfxVolume) }}
              />
            </div>
          </section>

          {/* Export Area & Active Scene Editor */}
          <div className="mt-auto flex flex-col gap-3.5 px-5 py-4">
            <p className="text-[12px] leading-snug text-neutral-400">{statusLine}</p>

            {supportWarnings.length > 0 && (
              <div className="rounded-md border border-amber-500/40 bg-amber-950/35 px-3 py-2.5 text-[11px] leading-snug text-amber-200">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  <span>Missing 3D assets detected</span>
                </div>
                <ul className="space-y-1 text-amber-100/90">
                  {supportWarnings.slice(0, 4).map((w, idx) => (
                    <li key={`${w.sceneIndex}-${w.category}-${w.requested}-${idx}`}>
                      Scene {w.sceneIndex + 1}: {w.category} &ldquo;{w.requested}&rdquo; is not built yet.
                    </li>
                  ))}
                  {supportWarnings.length > 4 && (
                    <li className="text-amber-300/90">
                      +{supportWarnings.length - 4} more item(s)
                    </li>
                  )}
                </ul>
              </div>
            )}

            <button
              type="button"
              onClick={handleRequestExport}
              disabled={isExporting}
              className="flex h-[44px] w-full items-center justify-center gap-2 rounded-md bg-[#f5b82e] px-4 text-[14px] font-bold text-[#14171a] hover:bg-[#ffca4d] disabled:opacity-65 transition-colors whitespace-nowrap"
            >
              {isExporting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isExporting ? `Exporting ${exportProgress}%` : 'Export MP4'}</span>
            </button>

            <button
              type="button"
              onClick={() => setEditorOpen(true)}
              className="flex w-full items-center justify-between gap-2 rounded-md border border-[#303742] bg-[#161a1e] px-3.5 py-3 text-left hover:border-[#4b5463] hover:bg-[#1e2329] transition-colors"
            >
              <div className="min-w-0">
                <div className="text-[12px] font-semibold text-neutral-200">
                  Edit scenes &amp; cast
                </div>
                <div className="truncate text-[11px] text-neutral-400 tabular-nums">
                  Scene {activeSceneInfo.sceneIndex + 1}/{project.scenes.length} ·{' '}
                  {activeSceneInfo.scene.title}
                </div>
              </div>
              <SlidersHorizontal className="h-4 w-4 shrink-0 text-neutral-400" />
            </button>
          </div>
        </aside>
      </div>

      {/* Studio Modals */}
      <StoryModal
        open={storyOpen}
        initialText={project.fullText}
        initialPartLabel={project.partLabel}
        onClose={() => setStoryOpen(false)}
        onGenerated={handleStoryGenerated}
      />

      <VoiceModal
        open={voiceOpen}
        storyText={project.fullText}
        currentVoice={voice}
        onClose={() => setVoiceOpen(false)}
        onSetVoice={handleSetVoice}
      />

      <MusicModal
        open={musicOpen}
        music={music}
        onClose={() => setMusicOpen(false)}
        onSelectPreset={(presetId: MusicPresetId) =>
          setMusic({ presetId, customUrl: undefined, customFileName: undefined })
        }
        onUploadMusic={(url, fileName) =>
          setMusic({ ...music, customUrl: url, customFileName: fileName })
        }
        onClearCustom={() =>
          setMusic({
            presetId: music.presetId === 'none' ? 'morning_acoustic' : music.presetId,
            customUrl: undefined,
            customFileName: undefined,
          })
        }
      />

      <SfxModal
        open={sfxOpen}
        customSfx={customSfx}
        onClose={() => setSfxOpen(false)}
        onAddCustomSfx={(asset) => setCustomSfx((prev) => [...prev, asset])}
        onRemoveCustomSfx={(id) =>
          setCustomSfx((prev) => prev.filter((item) => item.id !== id))
        }
      />

      <SceneEditorModal
        open={editorOpen}
        project={project}
        activeSceneIndex={activeSceneInfo.sceneIndex}
        onClose={() => setEditorOpen(false)}
        onUpdateProject={(updater) => setProject(updater)}
        onJumpToScene={handleJumpToScene}
      />

      {exportWarningOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-xl border border-amber-500/40 bg-[#1b1f24] p-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold text-white">
                  Missing 3D assets before export
                </h3>
                <p className="mt-1 text-[12px] leading-relaxed text-neutral-300">
                  This story mentions locations, actions, or props that do not have custom 3D assets yet. Exporting now may fall back to a substitute scene or pose.
                </p>
              </div>
            </div>
            <ul className="mt-4 max-h-48 space-y-2 overflow-y-auto rounded-lg border border-[#2c323b] bg-[#14171a] p-3 text-[12px] text-amber-100">
              {supportWarnings.map((w, idx) => (
                <li key={`${w.sceneIndex}-${w.category}-${w.requested}-${idx}`} className="leading-snug">
                  <span className="font-semibold text-amber-300">
                    Scene {w.sceneIndex + 1} ({w.category}):
                  </span>{' '}
                  {w.requested}
                  {w.message ? <span className="text-neutral-400"> — {w.message}</span> : null}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setExportWarningOpen(false)}
                className="rounded-md border border-[#3a424d] bg-[#22272f] px-3.5 py-2 text-[12px] font-semibold text-white hover:bg-[#2a313c]"
              >
                Go back &amp; edit
              </button>
              <button
                type="button"
                onClick={() => {
                  setExportWarningOpen(false);
                  void handleExportMp4();
                }}
                className="rounded-md bg-[#f5b82e] px-3.5 py-2 text-[12px] font-bold text-[#14171a] hover:bg-[#ffca4d]"
              >
                Export anyway
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
