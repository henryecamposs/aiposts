// Fecha y hora: 2026-12-08 21:09:02-04:00
// Módulo Mensajes y Agentes (Consolidado por usuario, Borde Accent para comentarios, Header Card de Post, Filtro Leídos/No Leídos y Compositor Enriquecido)

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Bot,
  ExternalLink,
  FileText,
  Globe,
  Image as ImageIcon,
  Info,
  Link2,
  MessageSquare,
  MessageSquareReply,
  Mic,
  PanelRightClose,
  PanelRightOpen,
  Paperclip,
  MapPin,
  Plus,
  Search,
  Send,
  Smile,
  Sparkles,
  Square,
  Tag,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useAppStore,
  type InboxConversation,
  type InboxMessage,
  type InboxReadFilter,
  type SocialChannelType,
} from '@aiposts/core';
import { getDataProvider } from '@/services/data-client';
import {
  Badge,
  BottomDrawer,
  Button,
  Card,
  ChannelBadge,
  ChannelBrandIcon,
  Input,
  SystemOriginBadge,
} from '@/components/ui/Primitives';
import {
  useAddTagMutation,
  useAgentsQuery,
  useAssignAgentMutation,
  useConversationsQuery,
  useDomainBotRoutesQuery,
  useMarkConversationReadMutation,
  useMessagesQuery,
  useSendRichMessageMutation,
  useSocialPostsQuery,
  useToggleBotPauseMutation,
  useUploadChatAttachmentMutation,
} from '@/hooks/queries/useAppQueries';
import { useResponsiveMode } from '@/hooks/responsive/useResponsive';

const CHANNEL_FILTERS: Array<{ id: SocialChannelType | 'all'; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'web_widget', label: 'Web' },
];

const READ_FILTERS: Array<{ id: InboxReadFilter; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'unread', label: 'No leídos' },
  { id: 'read', label: 'Leídos' },
];

const QUICK_EMOJIS = [
  '👋', '😊', '🙏', '🔥', '🚀', '✅', '💬', '⭐',
  '📦', '💳', '📲', '🤝', '🎉', '💡', '⏱️', '👍',
  '❤️', '📍', '🛒', '📄', '🎧', '✨', '👇', '💯',
];

function renderTextWithLinks(text: string) {
  const urlRegex = /(https?:\/\/[^\s]+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, idx) =>
    /^https?:\/\/[^\s]+$/.test(part) ? (
      <a
        key={idx}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className="underline font-semibold break-all hover:opacity-80"
      >
        {part}
      </a>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

interface InboxModuleProps {
  onOpenPublications?: () => void;
}

export const InboxModule: React.FC<InboxModuleProps> = ({ onOpenPublications }) => {
  const queryClient = useQueryClient();
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  const setPendingPublicationId = useAppStore((s) => s.setPendingPublicationId);
  const { isMobile } = useResponsiveMode();

  const [channelFilter, setChannelFilter] = useState<SocialChannelType | 'all'>('all');
  const [readFilter, setReadFilter] = useState<InboxReadFilter>('all');
  const [systemFilter, setSystemFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [newTag, setNewTag] = useState('');
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false);

  // Estados enriquecidos del compositor
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkDraft, setLinkDraft] = useState('');
  const [recordingAudio, setRecordingAudio] = useState(false);
  const [replyMode, setReplyMode] = useState<'dm' | 'comment'>('dm');
  const [targetCommentId, setTargetCommentId] = useState<string | undefined>(undefined);
  const [pendingImage, setPendingImage] = useState<{ file: File; previewUrl: string } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const docInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const { data: conversations = [] } = useConversationsQuery(channelFilter);
  const { data: socialPosts = [] } = useSocialPostsQuery('all');
  const { data: domainRoutes = [] } = useDomainBotRoutesQuery();

  const routeMap = useMemo(() => {
    const map = new Map<string, (typeof domainRoutes)[number]>();
    for (const r of domainRoutes) map.set(r.systemKey, r);
    return map;
  }, [domainRoutes]);

  const systemCounts = useMemo(() => {
    const counts: Record<string, number> = { all: conversations.length, unclassified: 0 };
    for (const c of conversations) {
      const key = c.sourceSystem || 'unclassified';
      counts[key] = (counts[key] ?? 0) + 1;
    }
    return counts;
  }, [conversations]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => {
      if (readFilter === 'unread' && c.unreadCount <= 0) return false;
      if (readFilter === 'read' && c.unreadCount > 0) return false;
      const convSys = c.sourceSystem || 'unclassified';
      if (systemFilter !== 'all' && convSys !== systemFilter) return false;
      if (!q) return true;
      return (
        c.contact.fullName.toLowerCase().includes(q) ||
        (c.contact.phone ?? '').toLowerCase().includes(q) ||
        (c.sourceDomain ?? '').toLowerCase().includes(q) ||
        convSys.toLowerCase().includes(q) ||
        c.lastMessagePreview.toLowerCase().includes(q)
      );
    });
  }, [conversations, readFilter, systemFilter, search]);

  const activeConv: InboxConversation | undefined =
    filtered.find((c) => c.id === selectedId) ?? (!isMobile ? filtered[0] : undefined);

  const { data: messages = [] } = useMessagesQuery(activeConv?.id ?? null);
  const { data: agents = [] } = useAgentsQuery();
  const sendRichMessage = useSendRichMessageMutation();
  const markRead = useMarkConversationReadMutation();
  const uploadAttachment = useUploadChatAttachmentMutation();
  const toggleBot = useToggleBotPauseMutation();
  const assignAgent = useAssignAgentMutation();
  const addTag = useAddTagMutation();

  // Marcar conversación como leída al abrirla si tenía no leídos
  useEffect(() => {
    if (activeConv && activeConv.unreadCount > 0) {
      markRead.mutate(activeConv.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeConv?.id]);

  // Detectar publicación de origen más reciente dentro del hilo abierto
  const latestCommentMsg = useMemo(
    () =>
      [...messages]
        .reverse()
        .find((m) => m.sourceType === 'post_comment' && (m.sourcePostId || m.sourceExternalPostId || m.sourceExternalCommentId)),
    [messages]
  );

  const linkedPost = useMemo(() => {
    if (!latestCommentMsg) return null;
    return (
      socialPosts.find(
        (p) =>
          (latestCommentMsg.sourcePostId && p.id === latestCommentMsg.sourcePostId) ||
          (latestCommentMsg.sourceExternalPostId &&
            p.externalPostId === latestCommentMsg.sourceExternalPostId)
      ) ?? null
    );
  }, [latestCommentMsg, socialPosts]);

  // Actualizar comentario objetivo por defecto al cambiar de conversación
  useEffect(() => {
    setTargetCommentId(latestCommentMsg?.sourceExternalCommentId);
    setReplyMode('dm');
  }, [activeConv?.id, latestCommentMsg?.sourceExternalCommentId]);

  // Suscripción Supabase Realtime + Sincronización periódica segura (sin rechazo no manejado)
  useEffect(() => {
    if (dataSource !== 'supabase' || !activeWorkspaceId) return;
    const provider = getDataProvider();
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['messages'] });
      queryClient.invalidateQueries({ queryKey: ['social-posts'] });
    };
    const unsubscribe = provider.subscribeToInboxChanges(activeWorkspaceId, refresh);
    const runSocialSync = () => {
      void provider
        .syncSocialInbox(activeWorkspaceId)
        .then((res) => {
          if (res.messenger > 0 || res.instagram > 0) refresh();
        })
        .catch(() => undefined);
    };
    runSocialSync();
    const timer = window.setInterval(runSocialSync, 30_000);
    return () => {
      unsubscribe();
      window.clearInterval(timer);
    };
  }, [activeWorkspaceId, dataSource, queryClient]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeConv?.id]);

  const handleOpenPostModal = () => {
    const postKey =
      linkedPost?.id ??
      latestCommentMsg?.sourcePostId ??
      latestCommentMsg?.sourceExternalPostId ??
      null;
    if (!postKey) return;
    setPendingPublicationId(postKey);
    onOpenPublications?.();
  };

  const handleSend = async (customText?: string) => {
    if (!activeConv || sendRichMessage.isPending) return;
    const text = (customText ?? draftText).trim();
    if (pendingImage) {
      const { file, previewUrl } = pendingImage;
      setPendingImage(null);
      try {
        const uploaded = await uploadAttachment.mutateAsync({ file, fileName: file.name });
        await sendRichMessage.mutateAsync({
          conversationId: activeConv.id,
          text,
          senderType: 'agent',
          msgType: 'image',
          mediaUrl: uploaded.url,
          attachmentName: uploaded.name,
          attachmentMime: uploaded.mime,
          replyMode: latestCommentMsg ? replyMode : 'dm',
          targetCommentId: latestCommentMsg ? (targetCommentId ?? latestCommentMsg.sourceExternalCommentId) : undefined,
          mentionUsername: activeConv.contact.handle || activeConv.contact.fullName,
        });
        URL.revokeObjectURL(previewUrl);
        setDraftText('');
        setShowEmojiPicker(false);
        toast.success('Imagen enviada al chat.');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Error subiendo o enviando la imagen.');
      }
      return;
    }
    if (!text) return;
    const mentionUser = activeConv.contact.handle || activeConv.contact.fullName;
    const isLinkOnly = /^https?:\/\/[^\s]+$/.test(text);
    try {
      await sendRichMessage.mutateAsync({
        conversationId: activeConv.id,
        text,
        senderType: 'agent',
        msgType: isLinkOnly ? 'link' : 'text',
        replyMode: latestCommentMsg ? replyMode : 'dm',
        targetCommentId: latestCommentMsg ? (targetCommentId ?? latestCommentMsg.sourceExternalCommentId) : undefined,
        mentionUsername: mentionUser,
      });
      setDraftText('');
      setShowEmojiPicker(false);
      toast.success(
        replyMode === 'comment' && latestCommentMsg
          ? `Publicado en el post mencionando a ${mentionUser}.`
          : `Enviado directo por ${activeConv.channel === 'whatsapp' ? 'WhatsApp' : activeConv.channel === 'instagram' ? 'Instagram DM' : activeConv.channel === 'web_widget' ? 'Chat Web' : 'Messenger'}.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo enviar el mensaje.');
    }
  };

  const handleUploadAndSendFile = async (
    file: Blob,
    fileName: string,
    msgType: 'image' | 'audio' | 'document'
  ) => {
    if (!activeConv) return;
    try {
      const uploaded = await uploadAttachment.mutateAsync({ file, fileName });
      await sendRichMessage.mutateAsync({
        conversationId: activeConv.id,
        text: draftText.trim() || (msgType === 'image' ? 'Imagen adjunta' : msgType === 'audio' ? 'Nota de audio' : fileName),
        senderType: 'agent',
        msgType,
        mediaUrl: uploaded.url,
        attachmentName: uploaded.name,
        attachmentMime: uploaded.mime,
        replyMode: 'dm',
      });
      setDraftText('');
      toast.success(
        msgType === 'image'
          ? 'Imagen enviada al chat.'
          : msgType === 'audio'
            ? 'Audio enviado al chat.'
            : 'Documento enviado al chat.'
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error subiendo o enviando el archivo.');
    }
  };

  const handleToggleAudioRecording = async () => {
    if (recordingAudio && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingAudio(false);
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      audioInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        void handleUploadAndSendFile(blob, `nota-voz-${Date.now()}.webm`, 'audio');
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordingAudio(true);
    } catch {
      audioInputRef.current?.click();
    }
  };

  const handleTakeover = async () => {
    if (!activeConv) return;
    const nextPaused = !activeConv.botPaused;
    try {
      await toggleBot.mutateAsync({ conversationId: activeConv.id, paused: nextPaused });
      toast.success(
        nextPaused
          ? 'Asistente pausado. Ahora respondes tú directamente en este chat.'
          : 'Asistente IA reactivado automáticamente para este chat.'
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo cambiar el estado del asistente.');
    }
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !newTag.trim()) return;
    await addTag.mutateAsync({ contactId: activeConv.contact.id, tag: newTag.trim() });
    setNewTag('');
    toast.success('Etiqueta guardada');
  };

  const selectCommentReplyTarget = (m: InboxMessage, mode: 'dm' | 'comment') => {
    setReplyMode(mode);
    setTargetCommentId(m.sourceExternalCommentId);
    if (mode === 'comment') {
      const mention = `@${(activeConv?.contact.handle || activeConv?.contact.fullName || '').replace(/^@/, '')} `;
      if (!draftText.startsWith('@')) {
        setDraftText(mention + draftText);
      }
      toast.info(`Responderás en la publicación mencionando a ${mention.trim()}`);
    } else {
      toast.info('Responderás por DM directo al usuario');
    }
  };

  const profilePanel = activeConv && (
    <div className="space-y-4">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-11 h-11 rounded-2xl bg-secondary text-primary font-bold flex items-center justify-center text-sm shrink-0">
          {activeConv.contact.avatarInitials}
        </div>
        <div className="min-w-0">
          <div className="text-sm font-bold font-display truncate" title={activeConv.contact.fullName}>
            {activeConv.contact.fullName}
          </div>
          <div className="text-xs text-muted-foreground truncate">{activeConv.contact.handle}</div>
        </div>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between p-2.5 rounded-xl bg-background border border-border">
          <span className="text-muted-foreground">Red social</span>
          <ChannelBadge channel={activeConv.channel} />
        </div>
        <div className="p-2.5 rounded-xl bg-background border border-border space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground inline-flex items-center gap-1.5 font-semibold">
              <Globe className="w-3.5 h-3.5 text-primary" /> Bot de Origen
            </span>
            {activeConv.sourceSystem && activeConv.sourceSystem !== 'unclassified' ? (
              <SystemOriginBadge
                label={
                  routeMap.get(activeConv.sourceSystem)?.displayName ?? activeConv.sourceSystem
                }
                tone={routeMap.get(activeConv.sourceSystem)?.badgeTone ?? 'lila'}
                domain={activeConv.sourceDomain}
              />
            ) : (
              <Badge tone="neutral">Sin origen web</Badge>
            )}
          </div>
          {activeConv.sourceDomain && (
            <div className="text-[10px] text-muted-foreground font-mono truncate">
              Dominio: {activeConv.sourceDomain}
            </div>
          )}
        </div>
        {activeConv.contact.city && (
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-background border border-border">
            <span className="text-muted-foreground inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" /> Ciudad
            </span>
            <span className="font-semibold">{activeConv.contact.city}</span>
          </div>
        )}
      </div>

      <div>
        <div className="text-xs font-bold mb-2 flex items-center gap-1.5">
          <UserCheck className="w-3.5 h-3.5 text-primary" /> Asignar Agente Humano
        </div>
        <div className="space-y-1.5 mb-3">
          {agents.map((ag) => (
            <button
              key={ag.id}
              type="button"
              onClick={() => {
                assignAgent.mutate({
                  conversationId: activeConv.id,
                  agentId: ag.id,
                  department: ag.department,
                });
                toast.success(`Chat asignado a ${ag.fullName} (${ag.department.toUpperCase()}).`);
              }}
              className={`w-full flex items-center justify-between p-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                activeConv.assignedAgentId === ag.id
                  ? 'bg-secondary border-primary text-secondary-foreground'
                  : 'bg-background border-border hover:border-primary/40'
              }`}
            >
              <span>{ag.fullName}</span>
              <Badge tone="soft">{ag.department.toUpperCase()}</Badge>
            </button>
          ))}
        </div>

        <div className="text-xs font-bold mb-2 flex items-center gap-1.5">
          <Tag className="w-3.5 h-3.5 text-primary" /> Etiquetas del cliente
        </div>
        <div className="flex flex-wrap gap-1.5 mb-2.5">
          {activeConv.contact.tags.map((tag) => (
            <Badge key={tag} tone="soft">
              {tag}
            </Badge>
          ))}
        </div>
        <form onSubmit={handleAddTag} className="flex gap-1.5">
          <Input
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            placeholder="Agregar etiqueta..."
            className="h-9 text-xs"
          />
          <Button type="submit" variant="secondary" size="icon" className="h-9 w-9 shrink-0" aria-label="Agregar">
            <Plus className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </div>
  );

  const listPanel = (
    <Card padding="sm" className="flex flex-col h-full gap-2.5">
      {/* Fila 1: Buscador + Estado de lectura | Fila 2: Canal + Sistema */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-12 gap-1.5">
          <div className="relative col-span-7">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar..."
              className="h-9 pl-8 pr-2 text-xs"
            />
          </div>
          <div className="col-span-5">
            <label htmlFor="inbox-read-select" className="sr-only">
              Filtrar por lectura
            </label>
            <select
              id="inbox-read-select"
              value={readFilter}
              onChange={(e) => setReadFilter(e.target.value as InboxReadFilter)}
              className="w-full h-9 rounded-xl bg-background border border-border px-2 text-xs font-semibold text-foreground focus:outline-none focus:border-primary transition cursor-pointer"
            >
              {READ_FILTERS.map((rf) => (
                <option key={rf.id} value={rf.id}>
                  {rf.id === 'all' ? 'Estado: Todos' : rf.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <div>
            <label htmlFor="inbox-channel-select" className="sr-only">
              Filtrar por canal
            </label>
            <select
              id="inbox-channel-select"
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value as SocialChannelType | 'all')}
              className="w-full h-9 rounded-xl bg-background border border-border px-2 text-xs font-semibold text-foreground focus:outline-none focus:border-primary transition cursor-pointer"
            >
              {CHANNEL_FILTERS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.id === 'all' ? 'Canal: Todos' : f.label}
                </option>
              ))}
            </select>
          </div>
          <div className="relative">
            <Globe className="w-3.5 h-3.5 text-primary absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="inbox-system-select" className="sr-only">
              Filtrar por sistema de origen
            </label>
            <select
              id="inbox-system-select"
              value={systemFilter}
              onChange={(e) => setSystemFilter(e.target.value)}
              className="w-full h-9 rounded-xl bg-background border border-border pl-7 pr-2 text-xs font-semibold text-foreground focus:outline-none focus:border-primary transition cursor-pointer"
            >
              <option value="all">Sistema ({systemCounts.all ?? 0})</option>
              {domainRoutes.map((r) => (
                <option key={r.systemKey} value={r.systemKey}>
                  {r.displayName.split('/')[0].trim()} ({systemCounts[r.systemKey] ?? 0})
                </option>
              ))}
              {(systemCounts.unclassified ?? 0) > 0 && (
                <option value="unclassified">Sin clasificar ({systemCounts.unclassified})</option>
              )}
            </select>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5">
        {filtered.map((conv) => {
          const selected = conv.id === activeConv?.id;
          const isUnread = conv.unreadCount > 0;
          const isPostThread = conv.threadKind
            ? conv.threadKind === 'post_comment'
            : conv.lastMessagePreview.startsWith('💬');
          return (
            <button
              key={conv.id}
              type="button"
              onClick={() => setSelectedId(conv.id)}
              className={`w-full text-left p-3 rounded-xl border transition flex items-start gap-3 cursor-pointer ${
                isPostThread ? 'border-l-4 border-l-accent' : ''
              } ${
                selected
                  ? 'bg-secondary border-primary/40'
                  : 'bg-background border-transparent hover:border-border'
              }`}
            >
              <div className="relative w-10 h-10 rounded-xl bg-primary/15 text-primary font-bold flex items-center justify-center text-xs shrink-0">
                {conv.contact.avatarInitials}
                <span
                  title={conv.channel}
                  className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-card border border-border flex items-center justify-center shadow-sm"
                >
                  <ChannelBrandIcon channel={conv.channel} className="w-3 h-3" />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-sm truncate ${
                      isUnread ? 'font-bold text-foreground' : 'font-medium text-foreground/85'
                    }`}
                  >
                    {conv.contact.fullName}
                  </span>
                  <span className="text-[10px] text-muted-foreground shrink-0">{conv.lastMessageTime}</span>
                </div>
                <p
                  className={`text-xs truncate mt-0.5 ${
                    isUnread ? 'font-bold text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  {conv.lastMessagePreview}
                </p>
                {isPostThread && conv.sourcePost?.caption && (
                  <p className="text-[10px] text-accent/90 truncate mt-0.5">
                    📌 {conv.sourcePost.caption}
                  </p>
                )}
                <div className="flex items-center justify-between mt-1.5 gap-1">
                  <div className="flex flex-wrap items-center gap-1">
                    <ChannelBadge channel={conv.channel} compact />
                    {isPostThread ? (
                      <Badge tone="lime" className="text-[9px] px-1.5 py-0">
                        Publicación
                      </Badge>
                    ) : (
                      <Badge tone="lila" className="text-[9px] px-1.5 py-0">
                        DM
                      </Badge>
                    )}
                    {conv.sourceSystem && conv.sourceSystem !== 'unclassified' && (
                      <SystemOriginBadge
                        label={routeMap.get(conv.sourceSystem)?.displayName.split('/')[0].trim() ?? conv.sourceSystem}
                        tone={routeMap.get(conv.sourceSystem)?.badgeTone ?? 'lila'}
                        domain={conv.sourceDomain}
                      />
                    )}
                  </div>
                  {isUnread && (
                    <span className="px-1.5 min-w-[20px] h-5 rounded-full bg-accent text-accent-foreground text-[10px] font-bold flex items-center justify-center">
                      {conv.unreadCount}
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );

  const headerThumbnail =
    linkedPost?.thumbnailUrl || linkedPost?.mediaUrl || latestCommentMsg?.sourcePostThumbnail || '';
  const headerPostTitle =
    linkedPost?.caption?.slice(0, 72) || latestCommentMsg?.sourcePostTitle || 'Publicación en Instagram / Facebook';

  const chatPanel = activeConv ? (
    <Card padding="none" className="flex flex-col h-full overflow-hidden">
      {/* Cabecera del Chat + Card Thumbnail de Publicación origen (si aplica) */}
      <div className="px-4 py-3 border-b border-border bg-card space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {isMobile && (
              <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setSelectedId(null)} aria-label="Volver">
                <ArrowLeft className="w-4 h-4" />
              </Button>
            )}
            <div className="relative w-9 h-9 rounded-xl bg-secondary text-primary font-bold flex items-center justify-center text-xs shrink-0">
              {activeConv.contact.avatarInitials}
              <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-card border border-border flex items-center justify-center">
                <ChannelBrandIcon channel={activeConv.channel} className="w-2.5 h-2.5" />
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold truncate">{activeConv.contact.fullName}</span>
                <ChannelBadge channel={activeConv.channel} compact />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant={activeConv.botPaused ? 'secondary' : 'accent'}
              size="icon"
              className="h-9 w-9"
              onClick={handleTakeover}
              title={activeConv.botPaused ? 'Activar asistente IA' : 'Responder yo (pausar bot)'}
              aria-label={activeConv.botPaused ? 'Activar asistente IA' : 'Responder yo'}
            >
              {activeConv.botPaused ? <Bot className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
            </Button>
            {isMobile ? (
              <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setMobileProfileOpen(true)} aria-label="Ver cliente">
                <Info className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="hidden lg:inline-flex h-9 w-9"
                onClick={() => setRightPanelCollapsed((v) => !v)}
                title={rightPanelCollapsed ? 'Expandir panel del cliente' : 'Contraer panel del cliente'}
                aria-label={rightPanelCollapsed ? 'Expandir panel del cliente' : 'Contraer panel del cliente'}
              >
                {rightPanelCollapsed ? (
                  <PanelRightOpen className="w-4 h-4" />
                ) : (
                  <PanelRightClose className="w-4 h-4" />
                )}
              </Button>
            )}
          </div>
        </div>

        {/* Card de Thumbnail de Publicación (abre esa publicación directamente en Publicaciones Modal) */}
        {latestCommentMsg && (
          <button
            type="button"
            onClick={handleOpenPostModal}
            className="w-full flex items-center gap-3 p-2 rounded-xl bg-background border border-accent/40 hover:border-accent text-left transition cursor-pointer"
          >
            <div className="w-11 h-11 rounded-lg bg-muted overflow-hidden shrink-0 flex items-center justify-center border border-border">
              {headerThumbnail ? (
                <img src={headerThumbnail} alt="Post" className="w-full h-full object-cover" />
              ) : (
                <ChannelBrandIcon channel={activeConv.channel} className="w-5 h-5" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-bold uppercase tracking-wide text-accent">
                Origen: Comentario en publicación
              </div>
              <div className="text-xs font-medium text-foreground truncate">{headerPostTitle}</div>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-primary shrink-0 pr-1">
              <span>Ver publicación</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </button>
        )}
      </div>

      {/* Burbujas del Chat */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-background/50">
        {messages.map((m) => {
          const isOutgoing = m.senderType !== 'contact';
          const isFromPost = m.sourceType === 'post_comment';
          const isPlainImage = m.msgType === 'image' && Boolean(m.mediaUrl) && !isFromPost;
          const captionText =
            m.text && m.text.trim() !== 'Imagen adjunta' ? m.text.trim() : '';

          if (isPlainImage) {
            return (
              <div key={m.id} className={`flex flex-col ${isOutgoing ? 'items-end' : 'items-start'}`}>
                <div className={`max-w-[78%] flex flex-col ${isOutgoing ? 'items-end' : 'items-start'}`}>
                  <a href={m.mediaUrl} target="_blank" rel="noopener noreferrer" className="block">
                    <img
                      src={m.mediaUrl}
                      alt={m.attachmentName || 'Imagen'}
                      className="rounded-xl max-h-64 w-auto object-cover"
                    />
                  </a>
                  {captionText && (
                    <p className="mt-1.5 text-sm text-foreground whitespace-pre-wrap break-words">
                      {renderTextWithLinks(captionText)}
                    </p>
                  )}
                </div>
                <span className="text-[10px] text-muted-foreground mt-1 px-1">
                  {m.senderType === 'bot' ? 'Asistente IA · ' : m.senderType === 'agent' ? 'Agente · ' : ''}
                  {m.sentAtLabel}
                </span>
              </div>
            );
          }

          return (
            <div key={m.id} className={`flex flex-col ${isOutgoing ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed space-y-2 ${
                  isOutgoing
                    ? 'bg-primary text-primary-foreground rounded-br-sm'
                    : 'bg-card border border-border text-foreground rounded-bl-sm'
                } ${isFromPost ? 'border-l-4 border-l-accent' : ''}`}
              >
                {isFromPost && (
                  <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wide opacity-90">
                    <span className="inline-flex items-center gap-1 text-accent">
                      <MessageSquareReply className="w-3 h-3" /> Comentario en publicación
                    </span>
                  </div>
                )}

                {m.msgType === 'image' && m.mediaUrl && (
                  <a href={m.mediaUrl} target="_blank" rel="noopener noreferrer" className="block">
                    <img
                      src={m.mediaUrl}
                      alt={m.attachmentName || 'Imagen adjunta'}
                      className="rounded-xl max-h-56 w-auto object-cover border border-border/40"
                    />
                  </a>
                )}

                {m.msgType === 'audio' && m.mediaUrl && (
                  <audio controls src={m.mediaUrl} className="w-full max-w-[260px]" />
                )}

                {m.msgType === 'document' && m.mediaUrl && (
                  <a
                    href={m.mediaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 p-2 rounded-xl bg-background/20 border border-current/20 text-xs font-semibold hover:underline"
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span className="truncate">{m.attachmentName || 'Documento adjunto'}</span>
                  </a>
                )}

                {m.text && <p className="whitespace-pre-wrap break-words">{renderTextWithLinks(m.text)}</p>}

                {/* Acciones rápidas por comentario para elegir DM o Respuesta en Publicación con @mención */}
                {!isOutgoing && isFromPost && m.sourceExternalCommentId && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-border/50">
                    <button
                      type="button"
                      onClick={() => selectCommentReplyTarget(m, 'dm')}
                      className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground hover:opacity-90 cursor-pointer"
                    >
                      <Send className="w-2.5 h-2.5" /> Al DM
                    </button>
                    <button
                      type="button"
                      onClick={() => selectCommentReplyTarget(m, 'comment')}
                      className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-accent/20 text-accent hover:bg-accent/30 cursor-pointer"
                    >
                      <MessageSquareReply className="w-2.5 h-2.5" /> En publicación (@)
                    </button>
                  </div>
                )}
              </div>
              <span className="text-[10px] text-muted-foreground mt-1 px-1">
                {m.senderType === 'bot' ? 'Asistente IA · ' : m.senderType === 'agent' ? 'Agente · ' : ''}
                {m.sentAtLabel}
              </span>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Respuesta sugerida + Selector DM/Post + Compositor Multi-Formato */}
      <div className="p-3 border-t border-border bg-card space-y-2 relative">
        {activeConv.suggestedReply && (
          <button
            type="button"
            onClick={() => handleSend(activeConv.suggestedReply)}
            className="w-full text-left px-3 py-2 rounded-xl bg-secondary/80 text-secondary-foreground text-xs flex items-center gap-2 hover:bg-secondary transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="truncate">
              <b>Sugerencia rápida:</b> {activeConv.suggestedReply}
            </span>
          </button>
        )}

        {/* Popover Emoticones */}
        {showEmojiPicker && (
          <div className="p-2.5 rounded-xl bg-card border border-border shadow-lg grid grid-cols-8 gap-1">
            {QUICK_EMOJIS.map((em) => (
              <button
                key={em}
                type="button"
                onClick={() => setDraftText((prev) => `${prev}${em}`)}
                className="h-8 rounded-lg hover:bg-secondary text-base flex items-center justify-center cursor-pointer"
              >
                {em}
              </button>
            ))}
          </div>
        )}

        {/* Popover Link */}
        {showLinkInput && (
          <div className="flex items-center gap-2 p-2 rounded-xl bg-background border border-border">
            <Link2 className="w-4 h-4 text-primary shrink-0" />
            <Input
              value={linkDraft}
              onChange={(e) => setLinkDraft(e.target.value)}
              placeholder="https://dpana.com.ve/..."
              className="h-8 text-xs"
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => {
                const clean = linkDraft.trim();
                if (!clean) return;
                setDraftText((prev) => (prev ? `${prev} ${clean}` : clean));
                setLinkDraft('');
                setShowLinkInput(false);
              }}
            >
              Insertar
            </Button>
          </div>
        )}

        {/* Selector de destino si hay comentarios de publicación */}
        {latestCommentMsg && (
          <div className="flex items-center justify-between text-[11px] px-1">
            <span className="text-muted-foreground">Destino de respuesta:</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setReplyMode('dm')}
                className={`px-2.5 py-0.5 rounded-full font-bold cursor-pointer ${
                  replyMode === 'dm' ? 'bg-primary text-primary-foreground' : 'bg-background border border-border'
                }`}
              >
                DM directo
              </button>
              <button
                type="button"
                onClick={() => setReplyMode('comment')}
                className={`px-2.5 py-0.5 rounded-full font-bold cursor-pointer ${
                  replyMode === 'comment' ? 'bg-accent text-accent-foreground' : 'bg-background border border-border'
                }`}
              >
                Publicación (@usuario)
              </button>
            </div>
          </div>
        )}

        {/* Previsualización de imagen adjunta (el texto de la caja será su pie de foto) */}
        {pendingImage && (
          <div className="flex items-center gap-2.5 px-1">
            <img
              src={pendingImage.previewUrl}
              alt="Vista previa"
              className="h-14 w-14 rounded-xl object-cover"
            />
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold truncate">{pendingImage.file.name}</div>
              <div className="text-[11px] text-muted-foreground">
                Escribe el mensaje abajo y pulsa enviar
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                URL.revokeObjectURL(pendingImage.previewUrl);
                setPendingImage(null);
              }}
            >
              Quitar
            </Button>
          </div>
        )}

        {/* Inputs ocultos para adjuntar Imágenes, Audio y Documentos */}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) {
              if (pendingImage) URL.revokeObjectURL(pendingImage.previewUrl);
              setPendingImage({ file: f, previewUrl: URL.createObjectURL(f) });
            }
          }}
        />
        <input
          ref={docInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void handleUploadAndSendFile(f, f.name, 'document');
          }}
        />
        <input
          ref={audioInputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f) void handleUploadAndSendFile(f, f.name, 'audio');
          }}
        />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-1.5"
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0"
            aria-label="Emoticones"
            onClick={() => {
              setShowEmojiPicker((v) => !v);
              setShowLinkInput(false);
            }}
          >
            <Smile className="w-4 h-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0"
            aria-label="Insertar enlace"
            onClick={() => {
              setShowLinkInput((v) => !v);
              setShowEmojiPicker(false);
            }}
          >
            <Link2 className="w-4 h-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0"
            aria-label="Enviar imagen"
            disabled={uploadAttachment.isPending}
            onClick={() => imageInputRef.current?.click()}
          >
            <ImageIcon className="w-4 h-4" />
          </Button>
          <Button
            type="button"
            variant={recordingAudio ? 'danger' : 'ghost'}
            size="icon"
            className="h-9 w-9 shrink-0"
            aria-label="Grabar o enviar audio"
            disabled={uploadAttachment.isPending}
            onClick={handleToggleAudioRecording}
          >
            {recordingAudio ? <Square className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0"
            aria-label="Enviar documento"
            disabled={uploadAttachment.isPending}
            onClick={() => docInputRef.current?.click()}
          >
            <Paperclip className="w-4 h-4" />
          </Button>

          <Input
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={
              recordingAudio
                ? 'Grabando nota de voz... toca detener para enviar'
                : replyMode === 'comment' && latestCommentMsg
                  ? `Responder en publicación mencionando a ${activeConv.contact.handle}...`
                  : activeConv.channel === 'whatsapp'
                    ? 'Responder directo al WhatsApp del cliente...'
                    : activeConv.channel === 'instagram'
                      ? 'Responder directo al DM de Instagram...'
                      : activeConv.channel === 'web_widget'
                        ? 'Responder directo al chat Web del visitante...'
                        : 'Responder directo al Messenger de Facebook...'
            }
            disabled={sendRichMessage.isPending}
          />
          <Button
            type="submit"
            variant="accent"
            size="icon"
            aria-label="Enviar mensaje"
            disabled={sendRichMessage.isPending || uploadAttachment.isPending}
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </Card>
  ) : (
    <Card className="h-full flex flex-col items-center justify-center text-center gap-2 text-muted-foreground">
      <MessageSquare className="w-10 h-10 text-primary/50" />
      <p className="text-sm font-bold text-foreground">Sin conversaciones con estos filtros</p>
      <p className="text-xs max-w-xs">
        Cuando un cliente escriba por WhatsApp, Instagram o Facebook, aparecerá aquí en tiempo real.
      </p>
    </Card>
  );

  if (isMobile) {
    return (
      <div className="min-h-[70vh]">
        {activeConv ? chatPanel : listPanel}
        <BottomDrawer
          open={mobileProfileOpen}
          title="Datos del cliente"
          onClose={() => setMobileProfileOpen(false)}
        >
          {profilePanel}
        </BottomDrawer>
      </div>
    );
  }

  return (
    <div className="flex gap-4 h-[calc(100vh-148px)] min-h-[540px]">
      <div className="w-[320px] xl:w-[350px] shrink-0 h-full overflow-hidden">{listPanel}</div>
      <div className="flex-1 min-w-0 h-full overflow-hidden">{chatPanel}</div>
      {!rightPanelCollapsed && (
        <div className="hidden lg:block w-[290px] xl:w-[320px] shrink-0 h-full overflow-y-auto">
          <Card className="h-full">{profilePanel}</Card>
        </div>
      )}
    </div>
  );
};
