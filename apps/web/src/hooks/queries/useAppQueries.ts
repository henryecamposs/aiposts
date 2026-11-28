// Fecha y hora: 2026-11-28 08:43:30-04:00
// Hooks TanStack Query para sincronización reactiva de datos por Workspace

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  useAppStore,
  type AutomationFlow,
  type ConnectChannelInput,
  type Contact,
  type PublishQueueItem,
  type QueueBucket,
  type SocialChannelType,
} from '@aiposts/core';
import { getDataProvider } from '@/services/data-client';

export function useWorkspacesQuery() {
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['workspaces', dataSource],
    queryFn: () => getDataProvider().listWorkspaces(),
  });
}

export function useDashboardSummaryQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['dashboard-summary', workspaceId, dataSource],
    queryFn: () => getDataProvider().getDashboardSummary(workspaceId),
  });
}

export function useChannelsQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['channels', workspaceId, dataSource],
    queryFn: () => getDataProvider().listChannels(workspaceId),
  });
}

export function useToggleChannelMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (channelId: string) => getDataProvider().toggleChannelConnection(channelId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['channels'] });
      qc.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });
}

export function useConnectChannelWithProviderMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ConnectChannelInput) => getDataProvider().connectChannelWithProvider(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['channels'] });
      qc.invalidateQueries({ queryKey: ['dashboard-summary'] });
    },
  });
}

export function useOnboardingLinksQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['onboarding-links', workspaceId, dataSource],
    queryFn: () => getDataProvider().listOnboardingLinks(workspaceId),
  });
}

export function useOnboardingLinkByTokenQuery(token: string | null) {
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['onboarding-link-token', token, dataSource],
    queryFn: () => (token ? getDataProvider().getOnboardingLinkByToken(token) : Promise.resolve(null)),
    enabled: Boolean(token),
  });
}

export function useCreateOnboardingLinkMutation() {
  const qc = useQueryClient();
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  return useMutation({
    mutationFn: (params: { allowedChannels: SocialChannelType[]; publicAppUrl?: string }) =>
      getDataProvider().createOnboardingLink(workspaceId, params.allowedChannels, params.publicAppUrl),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['onboarding-links'] }),
  });
}

export function useRevokeOnboardingLinkMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (linkId: string) => getDataProvider().revokeOnboardingLink(linkId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['onboarding-links'] }),
  });
}

export function useStartBaileysQrMutation() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  return useMutation({
    mutationFn: (riskConsentAccepted: boolean) =>
      getDataProvider().startBaileysQrSession(workspaceId, riskConsentAccepted),
  });
}

export function useFlowsQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['flows', workspaceId, dataSource],
    queryFn: () => getDataProvider().listFlows(workspaceId),
  });
}

export function useToggleFlowMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (flowId: string) => getDataProvider().toggleFlowStatus(flowId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['flows'] }),
  });
}

export function useSaveFlowMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (flow: AutomationFlow) => getDataProvider().saveFlow(flow),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['flows'] }),
  });
}

export function useConversationsQuery(channel: SocialChannelType | 'all' = 'all') {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['conversations', workspaceId, channel, dataSource],
    queryFn: () => getDataProvider().listConversations(workspaceId, channel),
  });
}

export function useMessagesQuery(conversationId: string | null) {
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['messages', conversationId, dataSource],
    queryFn: () => (conversationId ? getDataProvider().listMessages(conversationId) : Promise.resolve([])),
    enabled: Boolean(conversationId),
  });
}

export function useSendMessageMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, text }: { conversationId: string; text: string }) =>
      getDataProvider().sendMessage(conversationId, text, 'agent'),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['messages', vars.conversationId] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useToggleBotPauseMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, paused }: { conversationId: string; paused: boolean }) =>
      getDataProvider().toggleBotPause(conversationId, paused),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['conversations'] }),
  });
}

export function useContactsQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['contacts', workspaceId, dataSource],
    queryFn: () => getDataProvider().listContacts(workspaceId),
  });
}

export function useAddContactMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (contact: Omit<Contact, 'id'>) => getDataProvider().addContact(contact),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['contacts'] }),
  });
}

export function useAddTagMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ contactId, tag }: { contactId: string; tag: string }) =>
      getDataProvider().addTagToContact(contactId, tag),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['contacts'] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useStudioDraftQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['studio-draft', workspaceId, dataSource],
    queryFn: () => getDataProvider().getStudioDraft(workspaceId),
  });
}

export function useQueueQuery(bucket?: QueueBucket) {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['queue', workspaceId, bucket ?? 'all', dataSource],
    queryFn: () => getDataProvider().listQueue(workspaceId, bucket),
  });
}

export function useQueueMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['queue'] });
    qc.invalidateQueries({ queryKey: ['dashboard-summary'] });
  };

  return {
    enqueue: useMutation({
      mutationFn: (item: Omit<PublishQueueItem, 'id'>) => getDataProvider().enqueuePost(item),
      onSuccess: invalidate,
    }),
    publishNow: useMutation({
      mutationFn: (id: string) => getDataProvider().publishQueueItemNow(id),
      onSuccess: invalidate,
    }),
    approve: useMutation({
      mutationFn: (id: string) => getDataProvider().approveQueueItem(id),
      onSuccess: invalidate,
    }),
    clone: useMutation({
      mutationFn: (id: string) => getDataProvider().cloneQueueItem(id),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (id: string) => getDataProvider().deleteQueueItem(id),
      onSuccess: invalidate,
    }),
  };
}
