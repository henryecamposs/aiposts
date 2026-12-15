// Fecha y hora: 2026-11-29 07:35:30-04:00
// Hooks TanStack Query para sincronización reactiva de Bots, Tienda, CRM, Widget Web, Suscripciones y Redes

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  useAppStore,
  type AutomationFlow,
  type BotVariable,
  type ChannelBotExecutionMode,
  type ConnectChannelInput,
  type Contact,
  type CreateWorkspaceInput,
  type PaymentMethodConfig,
  type PublishQueueItem,
  type QueueBucket,
  type ReplyPostCommentInput,
  type SendRichMessageInput,
  type SocialChannelType,
  type StoreBranch,
  type StoreOrder,
  type StoreProduct,
  type UpdateContactCrmPatch,
  type UpdateWorkspaceAiConfigInput,
  type UpdateWorkspaceInput,
  type UpsertDomainBotRouteInput,
  type WebWidgetConfig,
} from '@aiposts/core';
import { getDataProvider } from '@/services/data-client';

export function useWorkspacesQuery() {
  const dataSource = useAppStore((s) => s.dataSource);
  const isAuthenticated = useAppStore((s) => s.isAuthenticated);
  return useQuery({
    queryKey: ['workspaces', dataSource],
    queryFn: () => getDataProvider().listWorkspaces(),
    enabled: isAuthenticated,
  });
}

export function useCreateWorkspaceMutation() {
  const qc = useQueryClient();
  const setActiveWorkspaceId = useAppStore((s) => s.setActiveWorkspaceId);
  return useMutation({
    mutationFn: (input: CreateWorkspaceInput) => getDataProvider().createWorkspace(input),
    onSuccess: (created) => {
      setActiveWorkspaceId(created.id);
      qc.invalidateQueries({ queryKey: ['workspaces'] });
    },
  });
}

export function useUpdateWorkspaceMutation() {
  const qc = useQueryClient();
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  return useMutation({
    mutationFn: (input: UpdateWorkspaceInput) => getDataProvider().updateWorkspace(workspaceId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workspaces'] }),
  });
}

export function useSubscriptionQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['subscription', workspaceId, dataSource],
    queryFn: () => getDataProvider().getSubscription(workspaceId),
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

export function useDeleteFlowMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (flowId: string) => getDataProvider().deleteFlow(flowId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['flows'] }),
  });
}

export function useDuplicateFlowMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (flowId: string) => getDataProvider().duplicateFlow(flowId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['flows'] }),
  });
}

export function useBotVariablesQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['bot-variables', workspaceId, dataSource],
    queryFn: () => getDataProvider().listBotVariables(workspaceId),
  });
}

export function useSaveBotVariableMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (variable: BotVariable) => getDataProvider().saveBotVariable(variable),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bot-variables'] }),
  });
}

export function useDeleteBotVariableMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => getDataProvider().deleteBotVariable(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['bot-variables'] }),
  });
}

export function useProductsQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['products', workspaceId, dataSource],
    queryFn: () => getDataProvider().listProducts(workspaceId),
  });
}

export function useSaveProductMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (product: StoreProduct) => getDataProvider().saveProduct(product),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }),
  });
}

export function useDeleteProductMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => getDataProvider().deleteProduct(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }),
  });
}

export function useImportProductsFromApiMutation() {
  const qc = useQueryClient();
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  return useMutation({
    mutationFn: (items: Array<Omit<StoreProduct, 'id' | 'workspaceId'>>) =>
      getDataProvider().importProductsFromApi(workspaceId, items),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['products'] }),
  });
}

export function useBranchesQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['branches', workspaceId, dataSource],
    queryFn: () => getDataProvider().listBranches(workspaceId),
  });
}

export function useSaveBranchMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (branch: StoreBranch) => getDataProvider().saveBranch(branch),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['branches'] }),
  });
}

export function useDeleteBranchMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => getDataProvider().deleteBranch(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['branches'] }),
  });
}

export function usePaymentMethodsQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['payment-methods', workspaceId, dataSource],
    queryFn: () => getDataProvider().listPaymentMethods(workspaceId),
  });
}

export function useSavePaymentMethodMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (method: PaymentMethodConfig) => getDataProvider().savePaymentMethod(method),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payment-methods'] }),
  });
}

export function useDeletePaymentMethodMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => getDataProvider().deletePaymentMethod(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['payment-methods'] }),
  });
}

export function useOrdersQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['orders', workspaceId, dataSource],
    queryFn: () => getDataProvider().listOrders(workspaceId),
  });
}

export function useCreateOrderMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (order: Omit<StoreOrder, 'id'>) => getDataProvider().createOrder(order),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['orders'] });
      qc.invalidateQueries({ queryKey: ['contacts'] });
    },
  });
}

export function useUpdateOrderStatusMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ orderId, status }: { orderId: string; status: StoreOrder['status'] }) =>
      getDataProvider().updateOrderStatus(orderId, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  });
}

export function useWebWidgetsQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['web-widgets', workspaceId, dataSource],
    queryFn: () => getDataProvider().listWebWidgets(workspaceId),
  });
}

export function useSaveWebWidgetMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (widget: WebWidgetConfig) => getDataProvider().saveWebWidget(widget),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['web-widgets'] }),
  });
}

export function useAgentsQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['agents', workspaceId, dataSource],
    queryFn: () => getDataProvider().listAgents(workspaceId),
  });
}

export function useAssignAgentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      conversationId: string;
      agentId: string;
      department: 'ventas' | 'soporte' | 'pedidos';
    }) => getDataProvider().assignConversationAgent(params.conversationId, params.agentId, params.department),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['conversations'] }),
  });
}

export function useConversationsQuery(channel: SocialChannelType | 'all' = 'all') {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['conversations', workspaceId, channel, dataSource],
    queryFn: () => getDataProvider().listConversations(workspaceId, channel),
    enabled: Boolean(workspaceId),
    refetchInterval: dataSource === 'supabase' ? 6000 : false,
  });
}

export function useMessagesQuery(conversationId: string | null) {
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['messages', conversationId, dataSource],
    queryFn: () => (conversationId ? getDataProvider().listMessages(conversationId) : Promise.resolve([])),
    enabled: Boolean(conversationId),
    refetchInterval: dataSource === 'supabase' ? 4000 : false,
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

export function useSendRichMessageMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SendRichMessageInput) => getDataProvider().sendRichMessage(input),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['messages', vars.conversationId] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
      qc.invalidateQueries({ queryKey: ['social-posts'] });
    },
  });
}

export function useMarkConversationReadMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (conversationId: string) => getDataProvider().markConversationRead(conversationId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['conversations'] }),
  });
}

export function useUploadChatAttachmentMutation() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  return useMutation({
    mutationFn: ({ file, fileName }: { file: Blob; fileName: string }) =>
      getDataProvider().uploadChatAttachment(workspaceId, file, fileName),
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

export function useUpdateContactCrmMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ contactId, patch }: { contactId: string; patch: UpdateContactCrmPatch }) =>
      getDataProvider().updateContactCrm(contactId, patch),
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
    publishDirect: useMutation({
      mutationFn: (input: {
        workspaceId: string;
        channels: SocialChannelType[];
        title: string;
        caption: string;
        hashtags: string[];
        kind: PublishQueueItem['kind'];
        format: PublishQueueItem['format'];
        imageUrl: string;
      }) => getDataProvider().publishPostDirect(input),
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

export function useSocialPostsQuery(platform: 'instagram' | 'facebook' | 'all' = 'all') {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['social-posts', workspaceId, platform, dataSource],
    queryFn: () => getDataProvider().listSocialPosts(workspaceId, platform),
    enabled: Boolean(workspaceId),
    refetchInterval: dataSource === 'supabase' ? 30_000 : false,
  });
}

export function useSyncSocialPostsMutation() {
  const qc = useQueryClient();
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  return useMutation({
    mutationFn: () => getDataProvider().syncSocialPosts(workspaceId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social-posts'] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}

export function useReplyPostCommentMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: ReplyPostCommentInput) => getDataProvider().replyPostComment(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['social-posts'] });
      qc.invalidateQueries({ queryKey: ['conversations'] });
      qc.invalidateQueries({ queryKey: ['messages'] });
    },
  });
}

export function useWorkspaceAiConfigQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['workspace-ai-config', workspaceId, dataSource],
    queryFn: () => getDataProvider().getWorkspaceAiConfig(workspaceId),
    enabled: Boolean(workspaceId),
  });
}

export function useSaveWorkspaceAiConfigMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateWorkspaceAiConfigInput) => getDataProvider().saveWorkspaceAiConfig(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['workspace-ai-config'] }),
  });
}

export function useChannelBotPoliciesQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['channel-bot-policies', workspaceId, dataSource],
    queryFn: () => getDataProvider().listChannelBotPolicies(workspaceId),
    enabled: Boolean(workspaceId),
  });
}

export function useSaveChannelBotPolicyMutation() {
  const qc = useQueryClient();
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  return useMutation({
    mutationFn: (input: {
      channel: SocialChannelType;
      executionMode: ChannelBotExecutionMode;
      grantedByUser?: boolean;
    }) =>
      getDataProvider().saveChannelBotPolicy({
        workspaceId,
        channel: input.channel,
        executionMode: input.executionMode,
        grantedByUser: input.grantedByUser,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['channel-bot-policies'] }),
  });
}

export function useDomainBotRoutesQuery() {
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  return useQuery({
    queryKey: ['domain-bot-routes', workspaceId, dataSource],
    queryFn: () => getDataProvider().listDomainBotRoutes(workspaceId),
    enabled: Boolean(workspaceId),
  });
}

export function useSaveDomainBotRouteMutation() {
  const qc = useQueryClient();
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  return useMutation({
    mutationFn: (input: UpsertDomainBotRouteInput) =>
      getDataProvider().saveDomainBotRoute(workspaceId, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['domain-bot-routes'] }),
  });
}

export function useDeleteDomainBotRouteMutation() {
  const qc = useQueryClient();
  const workspaceId = useAppStore((s) => s.activeWorkspaceId);
  return useMutation({
    mutationFn: (systemKey: string) => getDataProvider().deleteDomainBotRoute(workspaceId, systemKey),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['domain-bot-routes'] }),
  });
}

export function useUpdateConversationSystemMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      conversationId: string;
      sourceSystem: string;
      sourceDomain?: string | null;
      systemLocked?: boolean;
    }) => getDataProvider().updateConversationSystem(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['conversations'] }),
  });
}
