// Fecha y hora: 2026-11-29 07:47:30-04:00
// Módulo CRM Analítico de Clientes: Clasificación (Ya ha comprado, VIP, Producto en camino, Complicado, Bloqueado), Observaciones, Array de Productos Comprados, Estadísticas y DataTable con MoreVertical

import React, { useMemo, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
} from '@tanstack/react-table';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Search,
  Plus,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  ShieldBan,
  CheckCircle2,
  FileText,
  ShoppingBag,
  TrendingUp,
  AlertTriangle,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  computeCrmAnalytics,
  createContactSchema,
  useAppStore,
  type Contact,
  type ContactCrmCategory,
  type CreateContactFormValues,
  type SocialChannelType,
} from '@aiposts/core';
import {
  Badge,
  Button,
  Card,
  ChannelBadge,
  Input,
  ModalDialog,
  Textarea,
} from '@/components/ui/Primitives';
import {
  useAddContactMutation,
  useContactsQuery,
  useProductsQuery,
  useUpdateContactCrmMutation,
} from '@/hooks/queries/useAppQueries';

const columnHelper = createColumnHelper<Contact>();

const CRM_CATEGORY_META: Record<
  ContactCrmCategory,
  { label: string; tone: 'lime' | 'lila' | 'soft' | 'danger' }
> = {
  purchased: { label: 'Ya ha comprado', tone: 'lime' },
  vip: { label: 'Cliente VIP', tone: 'lila' },
  order_in_transit: { label: 'Producto en camino', tone: 'lila' },
  difficult: { label: 'Cliente complicado', tone: 'danger' },
  wholesale: { label: 'Mayorista', tone: 'lime' },
  lead: { label: 'Prospecto', tone: 'soft' },
  blocked: { label: 'Bloqueado', tone: 'danger' },
};

interface ContactsModuleProps {
  onOpenChat: () => void;
}

export const ContactsModule: React.FC<ContactsModuleProps> = ({ onOpenChat }) => {
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const { data: contacts = [] } = useContactsQuery();
  const { data: products = [] } = useProductsQuery();
  const addContact = useAddContactMutation();
  const updateCrm = useUpdateContactCrmMutation();

  const [globalFilter, setGlobalFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState<SocialChannelType | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<ContactCrmCategory | 'all'>('all');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Modal Ficha CRM del Cliente (Catalogar, Bloquear, Observaciones, Array de Productos Comprados)
  const [activeCrmContactId, setActiveCrmContactId] = useState<string | null>(null);
  const [observationInput, setObservationInput] = useState('');
  const [selectedProdIdToAdd, setSelectedProdIdToAdd] = useState('');

  const activeCrmContact = useMemo(
    () => contacts.find((c) => c.id === activeCrmContactId) ?? null,
    [contacts, activeCrmContactId]
  );

  // Estadísticas Analíticas en tiempo real
  const analytics = useMemo(() => computeCrmAnalytics(contacts), [contacts]);

  const filteredData = useMemo(() => {
    return contacts.filter((c) => {
      const matchChannel = channelFilter === 'all' || c.primaryChannel === channelFilter;
      if (!matchChannel) return false;
      if (categoryFilter === 'all') return true;
      const cats = new Set<ContactCrmCategory>(c.crmCategories ?? ['lead']);
      if (c.isBlocked) cats.add('blocked');
      if ((c.purchasedProducts ?? []).length > 0) cats.add('purchased');
      return cats.has(categoryFilter);
    });
  }, [contacts, channelFilter, categoryFilter]);

  const handleToggleCategory = async (contact: Contact, cat: ContactCrmCategory) => {
    const current = new Set<ContactCrmCategory>(contact.crmCategories ?? ['lead']);
    if (current.has(cat)) {
      current.delete(cat);
    } else {
      current.add(cat);
    }
    await updateCrm.mutateAsync({
      contactId: contact.id,
      patch: { crmCategories: Array.from(current) },
    });
    toast.success(`Clasificación de ${contact.fullName} actualizada.`);
  };

  const handleToggleBlock = async (contact: Contact) => {
    const nextBlocked = !contact.isBlocked;
    await updateCrm.mutateAsync({
      contactId: contact.id,
      patch: {
        isBlocked: nextBlocked,
        blockedReason: nextBlocked ? 'Bloqueado desde CRM (bots pausados)' : undefined,
      },
    });
    setOpenMenuId(null);
    toast.success(
      nextBlocked
        ? `${contact.fullName} ha sido bloqueado (los bots no le responderán).`
        : `${contact.fullName} desbloqueado.`
    );
  };

  const handleAddObservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCrmContact || !observationInput.trim()) return;
    await updateCrm.mutateAsync({
      contactId: activeCrmContact.id,
      patch: {
        observationText: observationInput.trim(),
        authorName: 'Henry Campos',
      },
    });
    setObservationInput('');
    toast.success('Observación registrada en la ficha del cliente.');
  };

  const handleAddPurchasedProduct = async () => {
    if (!activeCrmContact) return;
    const prod = products.find((p) => p.id === (selectedProdIdToAdd || products[0]?.id));
    if (!prod) return;
    await updateCrm.mutateAsync({
      contactId: activeCrmContact.id,
      patch: {
        purchasedProduct: {
          productId: prod.id,
          sku: prod.sku,
          productName: prod.name,
          category: prod.category,
          quantity: 1,
          unitPriceUsd: prod.priceUsd,
          orderCode: `ORD-CRM-${Math.floor(100 + Math.random() * 899)}`,
          purchasedAtIso: new Date().toISOString(),
          purchasedAtLabel: 'Recién registrado',
        },
      },
    });
    toast.success(`"${prod.name}" agregado al array de productos comprados del cliente.`);
  };

  const columns = useMemo(
    () => [
      columnHelper.accessor('fullName', {
        header: 'Cliente',
        cell: (info) => {
          const ct = info.row.original;
          return (
            <div className="flex items-center gap-2.5">
              <span
                className={`w-9 h-9 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 ${
                  ct.isBlocked
                    ? 'bg-destructive/20 text-destructive'
                    : 'bg-secondary text-primary'
                }`}
              >
                {ct.avatarInitials}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-foreground truncate flex items-center gap-1.5">
                  <span>{ct.fullName}</span>
                  {ct.isBlocked && <Badge tone="danger">Bloqueado</Badge>}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {ct.handle} · {ct.city ?? 'Venezuela'}
                </div>
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor('primaryChannel', {
        header: 'Red',
        cell: (info) => <ChannelBadge channel={info.getValue()} />,
      }),
      columnHelper.display({
        id: 'crmCategories',
        header: 'Catalogación CRM',
        cell: (info) => {
          const ct = info.row.original;
          const cats = ct.crmCategories?.length ? ct.crmCategories : (['lead'] as ContactCrmCategory[]);
          return (
            <div className="flex flex-wrap gap-1">
              {cats.map((c) => {
                const meta = CRM_CATEGORY_META[c] ?? CRM_CATEGORY_META.lead;
                return (
                  <Badge key={c} tone={meta.tone}>
                    {meta.label}
                  </Badge>
                );
              })}
            </div>
          );
        },
      }),
      columnHelper.display({
        id: 'purchasedProducts',
        header: 'Array de Productos Comprados',
        cell: (info) => {
          const items = info.row.original.purchasedProducts ?? [];
          if (items.length === 0) {
            return <span className="text-xs text-muted-foreground">Sin compras aún</span>;
          }
          const totalSpent = items.reduce((a, b) => a + b.quantity * b.unitPriceUsd, 0);
          return (
            <div className="space-y-0.5">
              <div className="text-xs font-mono font-bold text-primary">
                {items.length} producto(s) · ${totalSpent.toFixed(2)}
              </div>
              <div className="text-[11px] text-muted-foreground truncate max-w-[220px]">
                {items.map((p) => `${p.productName} (x${p.quantity})`).join(', ')}
              </div>
            </div>
          );
        },
      }),
      columnHelper.display({
        id: 'observations',
        header: 'Última Observación',
        cell: (info) => {
          const latest = info.row.original.observations?.[0];
          return latest ? (
            <div className="max-w-[210px]">
              <div className="text-xs text-foreground line-clamp-1">{latest.text}</div>
              <div className="text-[10px] text-muted-foreground">{latest.createdAtLabel}</div>
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          );
        },
      }),
      columnHelper.display({
        id: 'actions',
        header: '',
        cell: (info) => {
          const ct = info.row.original;
          const isOpen = openMenuId === ct.id;
          return (
            <div className="relative flex justify-end">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setOpenMenuId(isOpen ? null : ct.id)}
                aria-label="Acciones del cliente"
              >
                <MoreVertical className="w-4 h-4" />
              </Button>
              {isOpen && (
                <div className="absolute right-0 top-9 z-30 w-52 rounded-xl bg-card border border-border shadow-lg p-1.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCrmContactId(ct.id);
                      setOpenMenuId(null);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-secondary text-left cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-primary" />
                    <span>Catalogar / Observaciones / Compras</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      onOpenChat();
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-secondary text-left cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-primary" />
                    <span>Abrir chat en Mensajes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleBlock(ct)}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-destructive hover:bg-destructive/10 text-left cursor-pointer"
                  >
                    <ShieldBan className="w-3.5 h-3.5" />
                    <span>{ct.isBlocked ? 'Desbloquear cliente' : 'Bloquear cliente'}</span>
                  </button>
                </div>
              )}
            </div>
          );
        },
      }),
    ],
    [openMenuId, onOpenChat]
  );

  const table = useReactTable({
    data: filteredData,
    columns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 6 } },
  });

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateContactFormValues>({
    resolver: zodResolver(createContactSchema),
    defaultValues: {
      fullName: '',
      handle: '',
      primaryChannel: 'whatsapp',
      phone: '',
      city: 'Caracas',
      tag: 'Interesado',
    },
  });

  const onCreate = async (values: CreateContactFormValues) => {
    const initials = values.fullName
      .split(' ')
      .map((p) => p[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    await addContact.mutateAsync({
      workspaceId: activeWorkspaceId,
      fullName: values.fullName,
      handle: values.handle,
      avatarInitials: initials || 'CL',
      primaryChannel: values.primaryChannel,
      phone: values.phone,
      city: values.city,
      tags: values.tag ? [values.tag] : ['Nuevo'],
      crmCategories: ['lead'],
      isBlocked: false,
      observations: [],
      purchasedProducts: [],
      subscribed: true,
      within24hWindow: true,
      lastActiveLabel: 'Recién agregado',
    });
    setCreateModalOpen(false);
    reset();
    toast.success('Cliente agregado al CRM.');
  };

  return (
    <div className="space-y-4">
      {/* 1. Panel de Estadísticas Analíticas del CRM */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card padding="sm" className="space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Ya han comprado</span>
            <CheckCircle2 className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-bold font-mono">
            {analytics.purchasedContactsCount} / {analytics.totalContacts}
          </div>
          <Badge tone="lime">{analytics.purchasedConversionPercent}% conversión a compra</Badge>
        </Card>

        <Card padding="sm" className="space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Ventas Acumuladas CRM</span>
            <TrendingUp className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-bold font-mono">${analytics.totalRevenueUsd.toFixed(2)}</div>
          <span className="text-[11px] text-muted-foreground">
            Ticket promedio: ${analytics.averageTicketUsd.toFixed(2)}
          </span>
        </Card>

        <Card padding="sm" className="space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Producto en camino</span>
            <Truck className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-bold font-mono">{analytics.inTransitContactsCount}</div>
          <Badge tone="lila">{analytics.vipContactsCount} clientes VIP activos</Badge>
        </Card>

        <Card padding="sm" className="space-y-1">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Complicados / Bloqueados</span>
            <AlertTriangle className="w-4 h-4 text-destructive" />
          </div>
          <div className="text-2xl font-bold font-mono">
            {analytics.difficultContactsCount} / {analytics.blockedContactsCount}
          </div>
          <span className="text-[11px] text-muted-foreground">
            Atención prioritaria o bots pausados
          </span>
        </Card>
      </div>

      {/* Ranking rápido de Productos más comprados en el CRM */}
      {analytics.topPurchasedProducts.length > 0 && (
        <Card padding="sm" className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-primary">
            <ShoppingBag className="w-4 h-4" />
            <span>Top Productos Comprados por Clientes:</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {analytics.topPurchasedProducts.map((tp) => (
              <Badge key={tp.productId} tone="soft">
                {tp.productName}: {tp.totalUnits} uds (${tp.totalRevenueUsd.toFixed(0)})
              </Badge>
            ))}
          </div>
        </Card>
      )}

      {/* 2. Barra de Filtros CRM + DataTable */}
      <Card padding="none" className="overflow-hidden">
        <div className="p-4 border-b border-border space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder="Buscar cliente, ciudad o etiqueta..."
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={channelFilter}
                onChange={(e) => setChannelFilter(e.target.value as SocialChannelType | 'all')}
                className="rounded-xl bg-background border border-border px-3 py-2 text-xs font-semibold"
              >
                <option value="all">Todas las redes</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="instagram">Instagram</option>
                <option value="facebook">Facebook</option>
                <option value="tiktok">TikTok</option>
              </select>
              <Button variant="accent" size="sm" onClick={() => setCreateModalOpen(true)}>
                <Plus className="w-4 h-4" />
                <span>Agregar Cliente</span>
              </Button>
            </div>
          </div>

          {/* Filtros de Clasificación CRM */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                'all',
                'purchased',
                'vip',
                'order_in_transit',
                'difficult',
                'wholesale',
                'lead',
                'blocked',
              ] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-secondary-foreground'
                }`}
              >
                {cat === 'all'
                  ? `Todos (${contacts.length})`
                  : `${CRM_CATEGORY_META[cat].label} (${analytics.categoryBreakdown[cat] ?? 0})`}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-b border-border bg-muted/40">
                  {hg.headers.map((h) => (
                    <th key={h.id} className="px-4 py-3 text-[11px] font-bold uppercase text-muted-foreground">
                      {h.isPlaceholder ? null : flexRender(h.column.columnDef.header, h.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-border">
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="hover:bg-muted/25 transition">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3 align-middle">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
          <span>
            Mostrando {table.getRowModel().rows.length} de {filteredData.length} clientes
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>

      {/* Modal Ficha CRM Completa del Cliente (Catalogar, Bloquear, Observaciones, Array de Productos Comprados) */}
      <ModalDialog
        open={Boolean(activeCrmContact)}
        title={activeCrmContact ? `Ficha CRM: ${activeCrmContact.fullName}` : 'Ficha del Cliente'}
        subtitle="Cataloga al cliente, agrega observaciones, bloquea o registra productos comprados"
        onClose={() => setActiveCrmContactId(null)}
      >
        {activeCrmContact && (
          <div className="space-y-4 text-xs">
            {/* 1. Clasificación CRM y Bloqueo */}
            <div className="p-3 rounded-xl bg-background border border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-primary">Categorías del Cliente (Toca para activar/quitar)</span>
                <Button
                  variant={activeCrmContact.isBlocked ? 'secondary' : 'danger'}
                  size="sm"
                  onClick={() => void handleToggleBlock(activeCrmContact)}
                >
                  <ShieldBan className="w-3.5 h-3.5" />
                  <span>{activeCrmContact.isBlocked ? 'Desbloquear' : 'Bloquear Cliente'}</span>
                </Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    'purchased',
                    'vip',
                    'order_in_transit',
                    'difficult',
                    'wholesale',
                    'lead',
                  ] as ContactCrmCategory[]
                ).map((cat) => {
                  const active = (activeCrmContact.crmCategories ?? []).includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => void handleToggleCategory(activeCrmContact, cat)}
                      className={`px-2.5 py-1.5 rounded-xl font-bold border transition cursor-pointer ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-card text-muted-foreground border-border'
                      }`}
                    >
                      {CRM_CATEGORY_META[cat].label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Array de Productos Comprados */}
            <div className="p-3 rounded-xl bg-background border border-border space-y-2">
              <div className="font-bold text-primary">
                Array de Productos Comprados ({activeCrmContact.purchasedProducts?.length ?? 0})
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={selectedProdIdToAdd || products[0]?.id || ''}
                  onChange={(e) => setSelectedProdIdToAdd(e.target.value)}
                  className="flex-1 rounded-xl bg-card border border-border px-2.5 py-1.5 text-xs font-semibold"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (${p.priceUsd})
                    </option>
                  ))}
                </select>
                <Button variant="secondary" size="sm" onClick={() => void handleAddPurchasedProduct()}>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Registrar Compra</span>
                </Button>
              </div>

              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {(activeCrmContact.purchasedProducts ?? []).map((pp, i) => (
                  <div
                    key={`${pp.orderCode}-${i}`}
                    className="p-2 rounded-lg bg-card border border-border flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold">{pp.productName}</div>
                      <div className="text-[10px] font-mono text-muted-foreground">
                        {pp.orderCode} · {pp.purchasedAtLabel}
                      </div>
                    </div>
                    <span className="font-mono font-bold text-primary">
                      {pp.quantity}x ${pp.unitPriceUsd.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Observaciones e Historial */}
            <div className="p-3 rounded-xl bg-background border border-border space-y-2">
              <div className="font-bold text-primary">
                Observaciones del Cliente ({activeCrmContact.observations?.length ?? 0})
              </div>
              <form onSubmit={handleAddObservation} className="flex gap-2">
                <Textarea
                  rows={2}
                  value={observationInput}
                  onChange={(e) => setObservationInput(e.target.value)}
                  placeholder="Ej: Este cliente ya compró 2 equipos, prefiere entrega en Chacao..."
                />
                <Button type="submit" variant="accent" size="sm" className="shrink-0 self-end">
                  Guardar Nota
                </Button>
              </form>

              <div className="space-y-1.5 max-h-32 overflow-y-auto">
                {(activeCrmContact.observations ?? []).map((obs) => (
                  <div key={obs.id} className="p-2 rounded-lg bg-card border border-border">
                    <div className="text-foreground">{obs.text}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">
                      Por {obs.authorName} · {obs.createdAtLabel}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </ModalDialog>

      {/* Modal Agregar Cliente */}
      <ModalDialog
        open={createModalOpen}
        title="Agregar Nuevo Cliente al CRM"
        onClose={() => setCreateModalOpen(false)}
      >
        <form onSubmit={handleSubmit(onCreate)} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Nombre completo</label>
            <Input {...register('fullName')} placeholder="Ej: Ricardo Salazar" />
            {errors.fullName && <p className="text-destructive mt-1">{errors.fullName.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Usuario o Teléfono</label>
              <Input {...register('handle')} placeholder="@ricardo o +58 412..." />
            </div>
            <div>
              <label className="block font-semibold mb-1">Red principal</label>
              <select
                {...register('primaryChannel')}
                className="w-full rounded-xl bg-background border border-border px-3 py-2 text-xs font-semibold"
              >
                <option value="whatsapp">WhatsApp</option>
                <option value="instagram">Instagram</option>
                <option value="facebook">Facebook</option>
                <option value="tiktok">TikTok</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Ciudad</label>
              <Input {...register('city')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">Etiqueta inicial</label>
              <Input {...register('tag')} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCreateModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="accent">
              Guardar Cliente
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
