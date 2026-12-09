// Fecha y hora: 2026-12-08 21:09:02-04:00
// Módulo Publicaciones Facebook & Instagram: Analíticas por Tabs, Ordenamiento por Métricas y Modal de Comentarios/DM

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ExternalLink,
  Heart,
  MessageCircle,
  MessageSquareReply,
  RefreshCw,
  Search,
  Send,
  Share2,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  useAppStore,
  type PostSortOrder,
  type SocialPostCommentItem,
  type SocialPostItem,
} from '@aiposts/core';
import {
  Badge,
  Button,
  Card,
  ChannelBadge,
  ChannelBrandIcon,
  Input,
  ModalDialog,
} from '@/components/ui/Primitives';
import {
  useReplyPostCommentMutation,
  useSocialPostsQuery,
  useSyncSocialPostsMutation,
} from '@/hooks/queries/useAppQueries';

type AnalyticsTab = 'all' | 'instagram' | 'facebook';

const SORT_OPTIONS: Array<{ id: PostSortOrder; label: string }> = [
  { id: 'likes', label: 'Más me gusta' },
  { id: 'shares', label: 'Más compartidos' },
  { id: 'recent_comments', label: 'Comentarios recientes' },
  { id: 'published_at', label: 'Fecha de publicación' },
];

export const PublicationsModule: React.FC = () => {
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const dataSource = useAppStore((s) => s.dataSource);
  const pendingPublicationId = useAppStore((s) => s.pendingPublicationId);
  const setPendingPublicationId = useAppStore((s) => s.setPendingPublicationId);

  const [analyticsTab, setAnalyticsTab] = useState<AnalyticsTab>('all');
  const [sortBy, setSortBy] = useState<PostSortOrder>('published_at');
  const [search, setSearch] = useState('');
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [replyingComment, setReplyingComment] = useState<{
    comment: SocialPostCommentItem;
    target: 'comment' | 'dm';
  } | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [fbPagesReport, setFbPagesReport] = useState<
    Array<{ id: string; name: string; postsCount: number; commentsCount: number; error?: string }>
  >([]);

  const { data: posts = [], isLoading } = useSocialPostsQuery('all');
  const syncPosts = useSyncSocialPostsMutation();
  const replyPostComment = useReplyPostCommentMutation();

  // Sincronización automática inicial cuando está en vivo
  useEffect(() => {
    if (dataSource !== 'supabase' || !activeWorkspaceId) return;
    syncPosts.mutate(undefined, {
      onSuccess: (r) => {
        if (r.facebookPages) setFbPagesReport(r.facebookPages);
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeWorkspaceId, dataSource]);

  // Abrir Modal automáticamente si el usuario llegó tocando la Card de un post desde Mensajes
  useEffect(() => {
    if (!pendingPublicationId || !posts.length) return;
    const match = posts.find(
      (p) => p.id === pendingPublicationId || p.externalPostId === pendingPublicationId
    );
    if (match) {
      setSelectedPostId(match.id);
      setPendingPublicationId(null);
    }
  }, [pendingPublicationId, posts, setPendingPublicationId]);

  const tabPosts = useMemo(
    () =>
      analyticsTab === 'all' ? posts : posts.filter((p) => p.platform === analyticsTab),
    [posts, analyticsTab]
  );

  const kpis = useMemo(() => {
    const likes = tabPosts.reduce((acc, p) => acc + p.likesCount, 0);
    const shares = tabPosts.reduce((acc, p) => acc + p.sharesCount, 0);
    const comments = tabPosts.reduce((acc, p) => acc + p.commentsCount, 0);
    const saves = tabPosts.reduce((acc, p) => acc + p.savesCount, 0);
    const reach = tabPosts.reduce((acc, p) => acc + p.reachCount, 0);
    const interactions = likes + shares + comments + saves;
    const engRate =
      reach > 0 ? ((interactions / reach) * 100).toFixed(1) : tabPosts.length ? 'N/D' : '0.0';
    return { likes, shares, comments, saves, reach, count: tabPosts.length, engRate };
  }, [tabPosts]);

  const sortedPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = tabPosts.filter(
      (p) => !q || p.caption.toLowerCase().includes(q) || p.platform.includes(q)
    );
    return [...list].sort((a, b) => {
      if (sortBy === 'likes') return b.likesCount - a.likesCount;
      if (sortBy === 'shares') return b.sharesCount - a.sharesCount;
      if (sortBy === 'recent_comments') {
        const at = a.lastCommentAtIso ?? '';
        const bt = b.lastCommentAtIso ?? '';
        return bt.localeCompare(at) || b.commentsCount - a.commentsCount;
      }
      return b.publishedAtIso.localeCompare(a.publishedAtIso);
    });
  }, [tabPosts, search, sortBy]);

  const selectedPost: SocialPostItem | null = useMemo(
    () => posts.find((p) => p.id === selectedPostId) ?? null,
    [posts, selectedPostId]
  );

  const handleSendCommentReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPost || !replyingComment || !replyDraft.trim() || replyPostComment.isPending) return;
    try {
      await replyPostComment.mutateAsync({
        workspaceId: activeWorkspaceId,
        socialPostId: selectedPost.id,
        commentId: replyingComment.comment.externalCommentId,
        text: replyDraft.trim(),
        target: replyingComment.target,
        mentionUsername: replyingComment.comment.authorUsername,
      });
      toast.success(
        replyingComment.target === 'comment'
          ? `Respuesta publicada mencionando a @${replyingComment.comment.authorUsername}.`
          : `Mensaje enviado al DM de @${replyingComment.comment.authorUsername}.`
      );
      setReplyDraft('');
      setReplyingComment(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo enviar la respuesta.');
    }
  };

  return (
    <div className="space-y-4">
      {/* Cabecera con Tabs de Analíticas por Red */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 bg-background p-1 rounded-xl border border-border">
            {(
              [
                { id: 'all', label: 'Resumen Global' },
                { id: 'instagram', label: 'Instagram' },
                { id: 'facebook', label: 'Facebook' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setAnalyticsTab(t.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer ${
                  analyticsTab === t.id
                    ? 'bg-primary text-primary-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {t.id !== 'all' && <ChannelBrandIcon channel={t.id} className="w-3.5 h-3.5" />}
                <span>{t.label}</span>
              </button>
            ))}
          </div>

          <Button
            variant="secondary"
            size="sm"
            disabled={syncPosts.isPending}
            onClick={() =>
              syncPosts.mutate(undefined, {
                onSuccess: (r) => {
                  if (r.facebookPages) setFbPagesReport(r.facebookPages);
                  toast.success(`Sincronizadas ${r.instagram} IG y ${r.facebook} FB publicaciones.`);
                },
                onError: (err) =>
                  toast.error(err instanceof Error ? err.message : 'Error sincronizando publicaciones.'),
              })
            }
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncPosts.isPending ? 'animate-spin' : ''}`} />
            <span>{syncPosts.isPending ? 'Sincronizando...' : 'Sincronizar publicaciones'}</span>
          </Button>
        </div>

        {/* KPIs de Analíticas de la Pestaña */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          <div className="p-3 rounded-xl bg-background border border-border">
            <div className="text-[11px] text-muted-foreground flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5 text-primary" /> Publicaciones
            </div>
            <div className="text-xl font-bold font-display mt-1">{kpis.count}</div>
          </div>
          <div className="p-3 rounded-xl bg-background border border-border">
            <div className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Heart className="w-3.5 h-3.5 text-[#E1306C]" /> Me gusta
            </div>
            <div className="text-xl font-bold font-display mt-1">{kpis.likes.toLocaleString()}</div>
          </div>
          <div className="p-3 rounded-xl bg-background border border-border">
            <div className="text-[11px] text-muted-foreground flex items-center gap-1">
              <MessageCircle className="w-3.5 h-3.5 text-primary" /> Comentarios
            </div>
            <div className="text-xl font-bold font-display mt-1">{kpis.comments.toLocaleString()}</div>
          </div>
          <div className="p-3 rounded-xl bg-background border border-border">
            <div className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Share2 className="w-3.5 h-3.5 text-[#1877F2]" /> Compartidos
            </div>
            <div className="text-xl font-bold font-display mt-1">{kpis.shares.toLocaleString()}</div>
          </div>
          <div className="p-3 rounded-xl bg-background border border-border">
            <div className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Bookmark className="w-3.5 h-3.5 text-accent" /> Guardados
            </div>
            <div className="text-xl font-bold font-display mt-1">{kpis.saves.toLocaleString()}</div>
          </div>
          <div className="p-3 rounded-xl bg-background border border-border">
            <div className="text-[11px] text-muted-foreground">Interacción / Alcance</div>
            <div className="text-xl font-bold font-display mt-1">
              {kpis.engRate === 'N/D' ? 'N/D' : `${kpis.engRate}%`}
            </div>
          </div>
        </div>

        {analyticsTab === 'facebook' && fbPagesReport.length > 0 && (
          <div className="p-3 rounded-xl bg-background border border-border space-y-1.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Páginas de Facebook detectadas ({fbPagesReport.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {fbPagesReport.map((fp) => (
                <div
                  key={fp.id}
                  className="text-xs px-3 py-2 rounded-lg bg-card border border-border flex flex-wrap items-center gap-2 max-w-full"
                >
                  <span className="font-semibold text-foreground">{fp.name}</span>
                  <span className="text-[10px] text-muted-foreground">({fp.id})</span>
                  {fp.error ? (
                    <span className="text-[11px] text-red-400 break-words">
                      {fp.error.includes('pages_read_user_content')
                        ? 'Falta permiso Meta: pages_read_user_content (en el System User / App)'
                        : fp.error}
                    </span>
                  ) : (
                    <Badge tone={fp.postsCount > 0 ? 'lime' : 'neutral'}>
                      {`${fp.postsCount} posts · ${fp.commentsCount} coments.`}
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Barra de Búsqueda y Ordenamiento */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar publicación por texto o campaña..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSortBy(opt.id)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                sortBy === opt.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-card text-muted-foreground border border-border hover:text-foreground'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid de Publicaciones */}
      {isLoading ? (
        <Card className="py-10 text-center text-sm text-muted-foreground">
          Cargando publicaciones de Instagram y Facebook...
        </Card>
      ) : sortedPosts.length === 0 ? (
        <Card className="py-12 text-center space-y-2">
          <p className="text-sm font-bold">Aún no hay publicaciones sincronizadas en esta pestaña</p>
          <p className="text-xs text-muted-foreground">
            Presiona &ldquo;Sincronizar publicaciones&rdquo; para importar tus posts reales con sus comentarios y métricas.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedPosts.map((post) => (
            <Card
              key={post.id}
              interactive
              padding="none"
              onClick={() => {
                setSelectedPostId(post.id);
                setReplyingComment(null);
              }}
              className="overflow-hidden flex flex-col cursor-pointer hover:border-primary/50 transition"
            >
              <div className="relative h-48 bg-muted flex items-center justify-center overflow-hidden">
                {post.thumbnailUrl || post.mediaUrl ? (
                  <img
                    src={post.thumbnailUrl || post.mediaUrl}
                    alt={post.caption.slice(0, 60)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="p-4 text-xs text-muted-foreground text-center">
                    Publicación de texto ({post.platform})
                  </div>
                )}
                <div className="absolute top-2.5 left-2.5">
                  <ChannelBadge channel={post.platform} />
                </div>
                <div className="absolute bottom-2 right-2">
                  <Badge tone="neutral">{post.publishedAtLabel}</Badge>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <p className="text-xs text-foreground/90 line-clamp-3 leading-relaxed">
                  {post.caption || 'Sin descripción'}
                </p>

                <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-border text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1 text-[#E1306C]">
                    <Heart className="w-3.5 h-3.5" /> {post.likesCount}
                  </span>
                  <span className="inline-flex items-center gap-1 text-primary">
                    <MessageCircle className="w-3.5 h-3.5" /> {post.commentsCount}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#1877F2]">
                    <Share2 className="w-3.5 h-3.5" /> {post.sharesCount}
                  </span>
                  <span className="inline-flex items-center gap-1 text-accent">
                    <Bookmark className="w-3.5 h-3.5" /> {post.savesCount}
                  </span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Detallado de Publicación + Historial Completo de Comentarios y Respuestas */}
      <ModalDialog
        open={Boolean(selectedPost)}
        onClose={() => {
          setSelectedPostId(null);
          setReplyingComment(null);
          setReplyDraft('');
        }}
        title={
          selectedPost
            ? `Detalle de publicación (${selectedPost.platform === 'instagram' ? 'Instagram' : 'Facebook'})`
            : 'Publicación'
        }
        maxWidth="3xl"
      >
        {selectedPost && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-1">
            {/* Media y Métricas */}
            <div className="md:col-span-5 space-y-3">
              <div className="rounded-xl overflow-hidden bg-muted border border-border">
                {selectedPost.mediaUrl || selectedPost.thumbnailUrl ? (
                  <img
                    src={selectedPost.mediaUrl || selectedPost.thumbnailUrl}
                    alt="Publicación"
                    className="w-full max-h-80 object-cover"
                  />
                ) : (
                  <div className="p-6 text-xs text-muted-foreground">Publicación sin multimedia</div>
                )}
              </div>

              <div className="grid grid-cols-4 gap-2 text-center">
                <div className="p-2 rounded-xl bg-background border border-border">
                  <Heart className="w-3.5 h-3.5 text-[#E1306C] mx-auto" />
                  <div className="text-xs font-bold mt-1">{selectedPost.likesCount}</div>
                  <div className="text-[10px] text-muted-foreground">Likes</div>
                </div>
                <div className="p-2 rounded-xl bg-background border border-border">
                  <MessageCircle className="w-3.5 h-3.5 text-primary mx-auto" />
                  <div className="text-xs font-bold mt-1">{selectedPost.commentsCount}</div>
                  <div className="text-[10px] text-muted-foreground">Coments.</div>
                </div>
                <div className="p-2 rounded-xl bg-background border border-border">
                  <Share2 className="w-3.5 h-3.5 text-[#1877F2] mx-auto" />
                  <div className="text-xs font-bold mt-1">{selectedPost.sharesCount}</div>
                  <div className="text-[10px] text-muted-foreground">Compart.</div>
                </div>
                <div className="p-2 rounded-xl bg-background border border-border">
                  <Bookmark className="w-3.5 h-3.5 text-accent mx-auto" />
                  <div className="text-xs font-bold mt-1">{selectedPost.savesCount}</div>
                  <div className="text-[10px] text-muted-foreground">Guard.</div>
                </div>
              </div>

              {selectedPost.permalink && (
                <a
                  href={selectedPost.permalink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Abrir publicación original
                </a>
              )}
            </div>

            {/* Copy encima + Historial Completo de Comentarios/Conversaciones de la Publicación */}
            <div className="md:col-span-7 flex flex-col gap-3">
              <div className="p-3.5 rounded-xl bg-background border border-border space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Copy de la publicación
                  </span>
                  <ChannelBadge channel={selectedPost.platform} compact />
                </div>
                <p className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed max-h-36 overflow-y-auto pr-1">
                  {selectedPost.caption || 'Sin descripción'}
                </p>
              </div>

              <div className="flex items-center justify-between pt-1">
                <h4 className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Comentarios y conversaciones ({selectedPost.comments.length})
                </h4>
              </div>

              <div className="flex-1 max-h-[280px] overflow-y-auto space-y-2 pr-1">
                {selectedPost.comments.length === 0 ? (
                  <div className="p-6 text-center text-xs text-muted-foreground bg-background rounded-xl border border-border">
                    Aún no hay comentarios registrados en esta publicación.
                  </div>
                ) : (
                  selectedPost.comments.map((cmt) => (
                    <div
                      key={cmt.id}
                      className={`p-3 rounded-xl border text-xs space-y-2 ${
                        cmt.isOwnReply
                          ? 'bg-secondary/60 border-primary/30 ml-6'
                          : 'bg-background border-border border-l-4 border-l-accent'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-foreground">
                          {cmt.isOwnReply ? 'Tú / Marca' : `@${cmt.authorUsername.replace(/^@/, '')}`}
                        </span>
                        <span className="text-[10px] text-muted-foreground">{cmt.commentedAtLabel}</span>
                      </div>
                      <p className="text-foreground/90 whitespace-pre-wrap">{cmt.text}</p>

                      {!cmt.isOwnReply && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-[11px] px-2.5"
                            onClick={() => {
                              setReplyingComment({ comment: cmt, target: 'comment' });
                              setReplyDraft(`@${cmt.authorUsername.replace(/^@/, '')} `);
                            }}
                          >
                            <MessageSquareReply className="w-3 h-3 text-accent" />
                            <span>Responder en post</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            className="h-7 text-[11px] px-2.5"
                            onClick={() => {
                              setReplyingComment({ comment: cmt, target: 'dm' });
                              setReplyDraft('');
                            }}
                          >
                            <Send className="w-3 h-3 text-primary" />
                            <span>Responder al DM</span>
                          </Button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Caja Activa para Responder al Comentario o DM Seleccionado */}
              {replyingComment && (
                <form
                  onSubmit={handleSendCommentReply}
                  className="p-3 rounded-xl bg-secondary/40 border border-primary/30 space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-primary">
                      {replyingComment.target === 'comment'
                        ? `Respondiendo en publicación a @${replyingComment.comment.authorUsername.replace(/^@/, '')}`
                        : `Enviando DM directo a @${replyingComment.comment.authorUsername.replace(/^@/, '')}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setReplyingComment(null)}
                      className="text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <Input
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      placeholder="Escribe tu respuesta..."
                      disabled={replyPostComment.isPending}
                    />
                    <Button
                      type="submit"
                      variant="accent"
                      size="sm"
                      disabled={replyPostComment.isPending || !replyDraft.trim()}
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{replyPostComment.isPending ? 'Enviando...' : 'Enviar'}</span>
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
};
