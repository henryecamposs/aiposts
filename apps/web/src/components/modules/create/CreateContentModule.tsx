// Fecha y hora: 2026-11-28 08:51:00-04:00
// Módulo Crear Publicación & Videos Cortos (cero jerga técnica, sin etiqueta /brag, vista previa en vivo y envío a cola)

import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Image as ImageIcon,
  Clapperboard,
  Layers,
  Send,
  Clock,
  Bookmark,
  Volume2,
  Music,
  Check,
  Play,
  Upload,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useAppStore,
  type ContentFormat,
  type ContentKind,
  type PriorityTier,
  type QueueBucket,
  type SocialChannelType,
} from '@aiposts/core';
import { Badge, Button, Card, Input, Textarea } from '@/components/ui/Primitives';
import { useQueueMutations, useStudioDraftQuery } from '@/hooks/queries/useAppQueries';
import { renderPostCardToJpegBlob } from '@/lib/post-canvas-renderer';
import { getDataProvider } from '@/services/data-client';

interface CreateContentModuleProps {
  initialKind?: ContentKind;
  onQueued?: () => void;
}

export const CreateContentModule: React.FC<CreateContentModuleProps> = ({
  initialKind = 'post',
  onQueued,
}) => {
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  const { data: initialDraft } = useStudioDraftQuery();
  const { enqueue, publishDirect } = useQueueMutations();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [kind, setKind] = useState<ContentKind>(initialKind);
  const [format, setFormat] = useState<ContentFormat>(initialKind === 'video' ? '9:16' : '4:5');
  const [ideaInput, setIdeaInput] = useState('');
  const [title, setTitle] = useState('Controla tus ventas desde el celular');
  const [caption, setCaption] = useState('');
  const [hashtagsText, setHashtagsText] = useState('#ventas #negocios #novedad');
  const [channels, setChannels] = useState<SocialChannelType[]>(['instagram', 'facebook']);
  const [includeVoice, setIncludeVoice] = useState(true);
  const [includeMusic, setIncludeMusic] = useState(true);
  const [coverSecond, setCoverSecond] = useState(2);
  const [activeSceneIndex, setActiveSceneIndex] = useState(0);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [customImageFile, setCustomImageFile] = useState<File | null>(null);
  const [customImagePreview, setCustomImagePreview] = useState<string | null>(null);

  useEffect(() => {
    setKind(initialKind);
    setFormat(initialKind === 'video' ? '9:16' : '4:5');
  }, [initialKind]);

  useEffect(() => {
    if (!initialDraft) return;
    setIdeaInput(initialDraft.ideaInput);
    setTitle(initialDraft.title);
    setCaption(initialDraft.caption);
    setHashtagsText(initialDraft.hashtags.join(' '));
    setChannels(initialDraft.targetChannels);
    setCoverSecond(initialDraft.coverSecond);
  }, [initialDraft]);

  const scenes = initialDraft?.scenes ?? [];
  const currentScene = scenes[activeSceneIndex] ?? scenes[0];

  const toggleChannel = (ch: SocialChannelType) => {
    setChannels((prev) => (prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch]));
  };

  const handleEnhanceIdea = async () => {
    setIsEnhancing(true);
    try {
      const improved = await getDataProvider().enhanceIdea(ideaInput || title, kind);
      setTitle(improved.title);
      setCaption(improved.caption);
      setHashtagsText(improved.hashtags.join(' '));
      toast.success('Listo, mejoramos tu idea para atraer más mensajes.');
    } finally {
      setIsEnhancing(false);
    }
  };

  const resolvePublicImageUrl = async (): Promise<string> => {
    const provider = getDataProvider();
    if (customImageFile) {
      return provider.uploadPostMedia(activeWorkspaceId, customImageFile, customImageFile.name);
    }
    const jpegBlob = await renderPostCardToJpegBlob({
      title: title.trim() || 'dPana Soft, C.A.',
      caption: caption.trim() || ideaInput.trim() || 'Automatiza tu negocio con AIPOS Suite',
      format,
      brandLabel: '@dpanasoftve · dPana Soft',
    });
    return provider.uploadPostMedia(activeWorkspaceId, jpegBlob, `post-${Date.now()}.jpg`);
  };

  const handlePublishNowLive = async () => {
    if (channels.length === 0) {
      toast.error('Elige al menos una red social.');
      return;
    }
    const hashtags = hashtagsText
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean);

    setIsPublishing(true);
    try {
      const imageUrl = await resolvePublicImageUrl();
      const published = await publishDirect.mutateAsync({
        workspaceId: activeWorkspaceId,
        channels,
        title: title.trim() || 'Nueva publicación',
        caption: caption.trim() || ideaInput.trim() || '¡Mira nuestra nueva publicación!',
        hashtags,
        kind,
        format,
        imageUrl,
      });
      toast.success(
        published.permalink
          ? `¡Publicado en vivo en Instagram! (${published.permalink})`
          : '¡Publicado en vivo en Instagram!'
      );
      onQueued?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo publicar en redes.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleSendToQueue = async (bucket: QueueBucket, priorityTier: PriorityTier, label: string) => {
    if (channels.length === 0) {
      toast.error('Elige al menos una red social.');
      return;
    }
    const hashtags = hashtagsText
      .split(/\s+/)
      .map((t) => t.trim())
      .filter(Boolean);

    setIsPublishing(true);
    try {
      const mediaUrl = dataSource === 'supabase' ? await resolvePublicImageUrl() : undefined;
      await enqueue.mutateAsync({
        workspaceId: activeWorkspaceId,
        bucket,
        priorityTier,
        title: title.trim() || 'Nueva publicación',
        caption: caption.trim() || ideaInput.trim() || '¡Mira nuestra nueva publicación!',
        hashtags,
        kind,
        format,
        mediaGradient:
          kind === 'video'
            ? 'from-violet-600 via-purple-500 to-lime-400'
            : 'from-violet-600 to-indigo-500',
        mediaPreviewLabel:
          kind === 'video' ? 'Video • 18 seg' : kind === 'carousel' ? 'Carrusel • 4 fotos' : `Imagen ${format}`,
        mediaUrl,
        coverSecond: kind === 'video' ? coverSecond : undefined,
        channels,
        status: 'ready',
        scheduledLabel: label,
        countdownLabel: bucket === 'urgent' ? 'En 1 min' : bucket === 'immediate' ? 'En 5 min' : bucket === 'scheduled' ? 'En 5 horas' : undefined,
      });

      toast.success(
        bucket === 'repository'
          ? 'Guardado en tus borradores.'
          : `Tu ${kind === 'video' ? 'video' : 'publicación'} quedó listo (${label}).`
      );
      onQueued?.();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo programar la publicación.');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Selector simple de tipo de contenido */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-secondary p-1 rounded-xl gap-1">
          {[
            { id: 'post' as const, label: 'Imagen', Icon: ImageIcon },
            { id: 'video' as const, label: 'Video Corto', Icon: Clapperboard },
            { id: 'carousel' as const, label: 'Carrusel', Icon: Layers },
          ].map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setKind(id);
                if (id === 'video') setFormat('9:16');
              }}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                kind === id
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-secondary-foreground hover:opacity-80'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {([
            { id: '9:16', label: 'Vertical (Video)' },
            { id: '4:5', label: 'Post Alto' },
            { id: '1:1', label: 'Cuadrado' },
          ] as Array<{ id: ContentFormat; label: string }>).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFormat(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                format === f.id
                  ? 'bg-secondary border-primary text-secondary-foreground'
                  : 'bg-background border-border text-muted-foreground'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Estudio 3 Columnas (Desktop) / Apilado limpio (Móvil) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Columna 1: Idea y Redes */}
        <Card className="lg:col-span-4 space-y-4">
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label className="text-sm font-bold font-display">1. Cuéntanos tu idea</label>
              <Button variant="accent" size="sm" onClick={handleEnhanceIdea} disabled={isEnhancing}>
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isEnhancing ? 'Mejorando...' : 'Mejorar idea'}</span>
              </Button>
            </div>
            <Textarea
              rows={3}
              value={ideaInput}
              onChange={(e) => setIdeaInput(e.target.value)}
              placeholder="Ej. Quiero anunciar nuestro descuento del fin de semana..."
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Título corto</label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Texto de la publicación</label>
            <Textarea rows={4} value={caption} onChange={(e) => setCaption(e.target.value)} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1.5">Etiquetas (#)</label>
            <Input value={hashtagsText} onChange={(e) => setHashtagsText(e.target.value)} />
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-2">¿Dónde quieres publicarlo?</label>
            <div className="flex flex-wrap gap-2">
              {(['instagram', 'facebook', 'tiktok'] as SocialChannelType[]).map((ch) => {
                const active = channels.includes(ch);
                return (
                  <button
                    key={ch}
                    type="button"
                    onClick={() => toggleChannel(ch)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 transition cursor-pointer ${
                      active
                        ? 'bg-secondary border-primary text-secondary-foreground'
                        : 'bg-background border-border text-muted-foreground'
                    }`}
                  >
                    {active && <Check className="w-3.5 h-3.5 text-primary" />}
                    <span>{ch === 'instagram' ? 'Instagram' : ch === 'facebook' ? 'Facebook' : 'TikTok'}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {kind === 'video' && (
            <div className="pt-3 border-t border-border flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setIncludeVoice(!includeVoice)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer ${
                  includeVoice ? 'bg-secondary border-primary text-secondary-foreground' : 'bg-background border-border text-muted-foreground'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5" /> Voz narrada
              </button>
              <button
                type="button"
                onClick={() => setIncludeMusic(!includeMusic)}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border inline-flex items-center gap-1.5 cursor-pointer ${
                  includeMusic ? 'bg-secondary border-primary text-secondary-foreground' : 'bg-background border-border text-muted-foreground'
                }`}
              >
                <Music className="w-3.5 h-3.5" /> Música suave
              </button>
            </div>
          )}
        </Card>

        {/* Columna 2: Vista Previa Visual + Escenas de Video */}
        <Card className="lg:col-span-5 flex flex-col items-center justify-between gap-4">
          <div className="w-full flex items-center justify-between">
            <h2 className="text-sm font-bold font-display">2. Así se verá en tus redes</h2>
            <Badge tone="lime">{kind === 'video' ? 'Listo para Reels y TikTok' : 'Listo para publicar'}</Badge>
          </div>

          {/* Marco Visual */}
          <div
            className={`w-full ${
              format === '9:16' ? 'max-w-[230px] aspect-[9/16]' : format === '4:5' ? 'max-w-[280px] aspect-[4/5]' : 'max-w-[290px] aspect-square'
            } rounded-3xl bg-gradient-to-br from-violet-600 via-purple-600 to-lime-400 p-5 text-white flex flex-col justify-between shadow-lg relative overflow-hidden`}
          >
            {customImagePreview && (
              <img
                src={customImagePreview}
                alt="Vista previa subida"
                className="absolute inset-0 w-full h-full object-cover"
              />
            )}
            <div className="relative z-10 flex items-center justify-between">
              <span className="px-2.5 py-1 rounded-full bg-black/35 backdrop-blur-sm text-[10px] font-bold">
                {kind === 'video'
                  ? `Escena ${activeSceneIndex + 1} · ${currentScene?.label ?? 'Inicio'}`
                  : customImagePreview
                    ? 'Imagen propia'
                    : 'Arte IA automático'}
              </span>
              {kind === 'video' && (
                <span className="w-8 h-8 rounded-full bg-accent text-accent-foreground flex items-center justify-center">
                  <Play className="w-4 h-4 fill-current" />
                </span>
              )}
            </div>

            {!customImagePreview && (
              <div className="relative z-10 space-y-1.5">
                <div className="text-xl font-extrabold font-display leading-tight drop-shadow-sm">
                  {kind === 'video' && currentScene ? currentScene.headline : title}
                </div>
                <p className="text-xs text-white/90 leading-snug">
                  {kind === 'video' && currentScene ? currentScene.subtitle : caption.slice(0, 90)}
                </p>
              </div>
            )}

            <div className="relative z-10 flex items-center justify-between text-[11px] font-semibold bg-black/35 backdrop-blur-sm rounded-xl px-3 py-2">
              <span>Comenta "INFO"</span>
              <span className="text-accent font-bold">Ver más →</span>
            </div>
          </div>

          <div className="w-full flex items-center justify-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setCustomImageFile(f);
                setCustomImagePreview(URL.createObjectURL(f));
              }}
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{customImageFile ? 'Cambiar imagen' : 'Subir imagen propia'}</span>
            </Button>
            {customImagePreview && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  setCustomImageFile(null);
                  setCustomImagePreview(null);
                }}
              >
                <X className="w-3.5 h-3.5" />
                <span>Usar Arte IA</span>
              </Button>
            )}
          </div>

          {/* Tira de Escenas + Selector de Portada para Videos */}
          {kind === 'video' && scenes.length > 0 && (
            <div className="w-full space-y-3">
              <div className="grid grid-cols-4 gap-1.5">
                {scenes.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setActiveSceneIndex(idx)}
                    className={`p-2 rounded-xl border text-left transition cursor-pointer ${
                      activeSceneIndex === idx
                        ? 'bg-secondary border-primary text-secondary-foreground'
                        : 'bg-background border-border text-muted-foreground'
                    }`}
                  >
                    <div className="text-[11px] font-bold truncate">{sc.label}</div>
                    <div className="text-[10px] font-mono opacity-80">{sc.durationSec}s</div>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-background border border-border">
                <span className="text-xs font-semibold">Portada del video</span>
                <input
                  type="range"
                  min={0}
                  max={15}
                  value={coverSecond}
                  onChange={(e) => setCoverSecond(Number(e.target.value))}
                  className="flex-1 accent-primary"
                />
                <span className="text-xs font-mono font-bold text-primary">0:{String(coverSecond).padStart(2, '0')}</span>
              </div>
            </div>
          )}
        </Card>

        {/* Columna 3: Acciones Rápidas de Salida */}
        <Card className="lg:col-span-3 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div>
              <h2 className="text-sm font-bold font-display">3. ¿Cuándo quieres que salga?</h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Elige una opción y nosotros nos encargamos del resto.
              </p>
            </div>

            <div className="space-y-2.5 pt-1">
              <Button
                variant="accent"
                size="lg"
                className="w-full justify-start"
                disabled={isPublishing}
                onClick={handlePublishNowLive}
              >
                <Send className="w-4 h-4" />
                <span>{isPublishing ? 'Publicando...' : 'Publicar ahora en vivo'}</span>
              </Button>

              <Button
                variant="primary"
                size="lg"
                className="w-full justify-start"
                disabled={isPublishing}
                onClick={() => handleSendToQueue('immediate', 'immediate_5m', 'En 5 minutos')}
              >
                <Clock className="w-4 h-4" />
                <span>Enviar en 5 minutos</span>
              </Button>

              <Button
                variant="secondary"
                size="lg"
                className="w-full justify-start"
                disabled={isPublishing}
                onClick={() => handleSendToQueue('scheduled', 'scheduled_5h', 'Hoy más tarde')}
              >
                <Clock className="w-4 h-4" />
                <span>Programar en la agenda</span>
              </Button>

              <Button
                variant="outline"
                size="lg"
                className="w-full justify-start"
                disabled={isPublishing}
                onClick={() => handleSendToQueue('repository', 'scheduled_5h', 'Guardado')}
              >
                <Bookmark className="w-4 h-4" />
                <span>Guardar como borrador</span>
              </Button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-secondary/70 text-secondary-foreground text-xs space-y-1">
            <div className="font-bold">Consejo rápido</div>
            <p className="opacity-85 leading-relaxed">
              Los videos verticales cortos con una pregunta al inicio reciben hasta 3 veces más comentarios.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
};
