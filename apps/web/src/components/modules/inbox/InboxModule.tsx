// Fecha y hora: 2026-11-28 08:50:00-04:00
// Módulo Mensajes (Chat Omnicanal en vivo + Botón "Responder yo" + Perfil rápido del cliente)

import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Search,
  Send,
  Sparkles,
  UserCheck,
  Bot,
  ArrowLeft,
  Tag,
  Phone,
  MapPin,
  Plus,
  Info,
  MessageSquare,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore, type SocialChannelType } from '@aiposts/core';
import { getDataProvider } from '@/services/data-client';
import {
  Badge,
  BottomDrawer,
  Button,
  Card,
  ChannelBadge,
  Input,
} from '@/components/ui/Primitives';
import {
  useAddTagMutation,
  useAgentsQuery,
  useAssignAgentMutation,
  useConversationsQuery,
  useMessagesQuery,
  useSendMessageMutation,
  useToggleBotPauseMutation,
} from '@/hooks/queries/useAppQueries';
import { useResponsiveMode } from '@/hooks/responsive/useResponsive';

const CHANNEL_FILTERS: Array<{ id: SocialChannelType | 'all'; label: string }> = [
  { id: 'all', label: 'Todos' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'facebook', label: 'Facebook' },
];

export const InboxModule: React.FC = () => {
  const queryClient = useQueryClient();
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  const { isMobile } = useResponsiveMode();
  const [channelFilter, setChannelFilter] = useState<SocialChannelType | 'all'>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');
  const [newTag, setNewTag] = useState('');
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const { data: conversations = [] } = useConversationsQuery(channelFilter);
  const filtered = conversations.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      c.contact.fullName.toLowerCase().includes(q) ||
      (c.contact.phone ?? '').toLowerCase().includes(q) ||
      c.lastMessagePreview.toLowerCase().includes(q)
    );
  });

  const activeConv =
    filtered.find((c) => c.id === selectedId) ?? (!isMobile ? filtered[0] : undefined);

  const { data: messages = [] } = useMessagesQuery(activeConv?.id ?? null);
  const { data: agents = [] } = useAgentsQuery();
  const sendMessage = useSendMessageMutation();
  const toggleBot = useToggleBotPauseMutation();
  const assignAgent = useAssignAgentMutation();
  const addTag = useAddTagMutation();

  // Suscripción Supabase Realtime + Sincronización periódica de Messenger / Instagram DM
  useEffect(() => {
    if (dataSource !== 'supabase' || !activeWorkspaceId) return;
    const provider = getDataProvider();
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ['conversations'] });
      queryClient.invalidateQueries({ queryKey: ['messages'] });
    };
    const unsubscribe = provider.subscribeToInboxChanges(activeWorkspaceId, refresh);
    const runSocialSync = () => {
      void provider.syncSocialInbox(activeWorkspaceId).then((res) => {
        if (res.messenger > 0 || res.instagram > 0) refresh();
      });
    };
    runSocialSync();
    const timer = window.setInterval(runSocialSync, 30_000);
    return () => {
      unsubscribe();
      window.clearInterval(timer);
    };
  }, [activeWorkspaceId, dataSource, queryClient]);

  // Scroll automático al último mensaje
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeConv?.id]);

  const handleSend = async (customText?: string) => {
    if (!activeConv || sendMessage.isPending) return;
    const text = (customText ?? draftText).trim();
    if (!text) return;
    try {
      await sendMessage.mutateAsync({ conversationId: activeConv.id, text });
      setDraftText('');
      if (dataSource === 'supabase') {
        const label =
          activeConv.channel === 'whatsapp'
            ? 'WhatsApp'
            : activeConv.channel === 'instagram'
              ? 'Instagram DM'
              : 'Facebook Messenger';
        toast.success(`Enviado por ${label} (asistente pausado en este chat).`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo enviar el mensaje.');
    }
  };

  const handleTakeover = async () => {
    if (!activeConv) return;
    const nextPaused = !activeConv.botPaused;
    try {
      await toggleBot.mutateAsync({ conversationId: activeConv.id, paused: nextPaused });
      toast.success(
        nextPaused
          ? 'Kalixto pausado. Ahora respondes tú directamente en este chat.'
          : 'Kalixto reactivado automáticamente para este chat.'
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo cambiar el estado del bot.');
    }
  };

  const handleAddTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !newTag.trim()) return;
    await addTag.mutateAsync({ contactId: activeConv.contact.id, tag: newTag.trim() });
    setNewTag('');
    toast.success('Etiqueta guardada');
  };

  const profilePanel = activeConv && (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-2xl bg-secondary text-primary font-bold flex items-center justify-center text-base">
          {activeConv.contact.avatarInitials}
        </div>
        <div className="min-w-0">
          <div className="text-base font-bold font-display truncate">{activeConv.contact.fullName}</div>
          <div className="text-xs text-muted-foreground truncate">{activeConv.contact.handle}</div>
        </div>
      </div>

      <div className="space-y-2 text-xs">
        <div className="flex items-center justify-between p-2.5 rounded-xl bg-background border border-border">
          <span className="text-muted-foreground">Red social</span>
          <ChannelBadge channel={activeConv.channel} />
        </div>
        {activeConv.contact.phone && (
          <div className="flex items-center justify-between p-2.5 rounded-xl bg-background border border-border">
            <span className="text-muted-foreground inline-flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5" /> Teléfono
            </span>
            <span className="font-mono font-semibold">{activeConv.contact.phone}</span>
          </div>
        )}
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
    <Card padding="sm" className="flex flex-col h-full gap-3">
      <div className="relative">
        <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar conversación..."
          className="pl-9"
        />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {CHANNEL_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setChannelFilter(f.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition shrink-0 cursor-pointer ${
              channelFilter === f.id
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-muted-foreground border border-border hover:text-foreground'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto space-y-1.5">
        {filtered.map((conv) => {
          const selected = conv.id === activeConv?.id;
          return (
            <button
              key={conv.id}
              type="button"
              onClick={() => setSelectedId(conv.id)}
              className={`w-full text-left p-3 rounded-xl border transition flex items-start gap-3 cursor-pointer ${
                selected
                  ? 'bg-secondary border-primary/40'
                  : 'bg-background border-transparent hover:border-border'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary font-bold flex items-center justify-center text-xs shrink-0">
                {conv.contact.avatarInitials}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold truncate">{conv.contact.fullName}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0">{conv.lastMessageTime}</span>
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{conv.lastMessagePreview}</p>
                <div className="flex items-center justify-between mt-1.5">
                  <ChannelBadge channel={conv.channel} compact />
                  {conv.unreadCount > 0 && (
                    <span className="w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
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

  const chatPanel = activeConv ? (
    <Card padding="none" className="flex flex-col h-full overflow-hidden">
      {/* Cabecera del Chat */}
      <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2 bg-card">
        <div className="flex items-center gap-2.5 min-w-0">
          {isMobile && (
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => setSelectedId(null)} aria-label="Volver">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          )}
          <div className="w-9 h-9 rounded-xl bg-secondary text-primary font-bold flex items-center justify-center text-xs shrink-0">
            {activeConv.contact.avatarInitials}
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold truncate">{activeConv.contact.fullName}</div>
            <div className="flex items-center gap-1.5">
              <ChannelBadge channel={activeConv.channel} compact />
              <span className="text-[11px] text-muted-foreground">
                {activeConv.botPaused ? 'Atendiendo tú' : 'Asistente activo'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <Button variant={activeConv.botPaused ? 'secondary' : 'accent'} size="sm" onClick={handleTakeover}>
            {activeConv.botPaused ? (
              <>
                <Bot className="w-3.5 h-3.5" />
                <span>Activar asistente</span>
              </>
            ) : (
              <>
                <UserCheck className="w-3.5 h-3.5" />
                <span>Responder yo</span>
              </>
            )}
          </Button>
          {isMobile && (
            <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => setMobileProfileOpen(true)} aria-label="Ver cliente">
              <Info className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>

      {/* Burbujas del Chat */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-background/50">
        {messages.map((m) => {
          const isOutgoing = m.senderType !== 'contact';
          return (
            <div key={m.id} className={`flex flex-col ${isOutgoing ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  isOutgoing
                    ? 'bg-primary text-primary-foreground rounded-br-sm'
                    : 'bg-card border border-border text-foreground rounded-bl-sm'
                }`}
              >
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
              </div>
              <span className="text-[10px] text-muted-foreground mt-1 px-1">
                {m.senderType === 'bot' ? 'Kalixto IA · ' : m.senderType === 'agent' ? 'Agente · ' : ''}
                {m.sentAtLabel}
              </span>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Respuesta sugerida + Composer */}
      <div className="p-3 border-t border-border bg-card space-y-2">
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
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <Input
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            placeholder={
              activeConv.channel === 'whatsapp'
                ? 'Responder directo al WhatsApp del cliente...'
                : activeConv.channel === 'instagram'
                  ? 'Responder directo al DM de Instagram...'
                  : 'Responder directo al Messenger de Facebook...'
            }
            disabled={sendMessage.isPending}
          />
          <Button
            type="submit"
            variant="accent"
            size="icon"
            aria-label="Enviar mensaje"
            disabled={sendMessage.isPending}
          >
            <Send className="w-4 h-4" />
          </Button>
        </form>
      </div>
    </Card>
  ) : (
    <Card className="h-full flex flex-col items-center justify-center text-center gap-2 text-muted-foreground">
      <MessageSquare className="w-10 h-10 text-primary/50" />
      <p className="text-sm font-bold text-foreground">Sin conversaciones seleccionadas</p>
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
    <div className="grid grid-cols-12 gap-4 h-[calc(100vh-148px)] min-h-[540px]">
      <div className="col-span-4 xl:col-span-3 h-full overflow-hidden">{listPanel}</div>
      <div className="col-span-8 xl:col-span-6 h-full overflow-hidden">{chatPanel}</div>
      <div className="hidden xl:block xl:col-span-3 h-full overflow-y-auto">
        <Card className="h-full">{profilePanel}</Card>
      </div>
    </div>
  );
};
