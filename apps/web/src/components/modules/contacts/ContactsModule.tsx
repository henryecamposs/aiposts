// Fecha y hora: 2026-11-28 08:53:00-04:00
// Módulo Clientes con TanStack Table (paginación + filtros + menú 3 puntos MoreVertical) y modal RHF+Zod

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
  Tag,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  createContactSchema,
  useAppStore,
  type Contact,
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
} from '@/components/ui/Primitives';
import {
  useAddContactMutation,
  useAddTagMutation,
  useContactsQuery,
} from '@/hooks/queries/useAppQueries';
import { useResponsiveMode } from '@/hooks/responsive/useResponsive';

const columnHelper = createColumnHelper<Contact>();

interface ContactsModuleProps {
  onOpenChat: () => void;
}

export const ContactsModule: React.FC<ContactsModuleProps> = ({ onOpenChat }) => {
  const { isMobile } = useResponsiveMode();
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const { data: contacts = [] } = useContactsQuery();
  const addContact = useAddContactMutation();
  const addTag = useAddTagMutation();

  const [globalFilter, setGlobalFilter] = useState('');
  const [channelFilter, setChannelFilter] = useState<SocialChannelType | 'all'>('all');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const filteredData = useMemo(() => {
    return contacts.filter((c) => channelFilter === 'all' || c.primaryChannel === channelFilter);
  }, [contacts, channelFilter]);

  const columns = useMemo(
    () => [
      columnHelper.accessor('fullName', {
        header: 'Cliente',
        cell: (info) => {
          const ct = info.row.original;
          return (
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-secondary text-primary font-bold text-xs flex items-center justify-center shrink-0">
                {ct.avatarInitials}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-bold text-foreground truncate">{ct.fullName}</div>
                <div className="text-xs text-muted-foreground truncate">{ct.handle}</div>
              </div>
            </div>
          );
        },
      }),
      columnHelper.accessor('primaryChannel', {
        header: 'Red',
        cell: (info) => <ChannelBadge channel={info.getValue()} />,
      }),
      columnHelper.accessor('tags', {
        header: 'Etiquetas',
        cell: (info) => (
          <div className="flex flex-wrap gap-1">
            {info.getValue().map((t) => (
              <Badge key={t} tone="soft">
                {t}
              </Badge>
            ))}
          </div>
        ),
      }),
      columnHelper.accessor('city', {
        header: 'Ciudad',
        cell: (info) => <span className="text-xs text-muted-foreground">{info.getValue() ?? '—'}</span>,
      }),
      columnHelper.accessor('lastActiveLabel', {
        header: 'Último mensaje',
        cell: (info) => <span className="text-xs font-mono text-muted-foreground">{info.getValue()}</span>,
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
                aria-label="Opciones del cliente"
                onClick={() => setOpenMenuId(isOpen ? null : ct.id)}
              >
                <MoreVertical className="w-4 h-4" />
              </Button>
              {isOpen && (
                <div className="absolute right-0 top-9 z-20 w-44 rounded-xl bg-card border border-border shadow-lg p-1.5 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenuId(null);
                      onOpenChat();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold hover:bg-secondary flex items-center gap-2 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-primary" /> Abrir chat
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      setOpenMenuId(null);
                      await addTag.mutateAsync({ contactId: ct.id, tag: 'VIP' });
                      toast.success(`"${ct.fullName}" marcado como VIP`);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold hover:bg-secondary flex items-center gap-2 cursor-pointer"
                  >
                    <Tag className="w-3.5 h-3.5 text-primary" /> Marcar como VIP
                  </button>
                </div>
              )}
            </div>
          );
        },
      }),
    ],
    [openMenuId, addTag, onOpenChat]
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
      primaryChannel: 'instagram',
      phone: '',
      city: 'Caracas',
      tag: 'Interesado',
    },
  });

  const onAddContact = async (values: CreateContactFormValues) => {
    const initials = values.fullName
      .split(' ')
      .slice(0, 2)
      .map((s) => s[0]?.toUpperCase() ?? '')
      .join('');
    await addContact.mutateAsync({
      workspaceId: activeWorkspaceId,
      fullName: values.fullName,
      handle: values.handle,
      avatarInitials: initials || 'CL',
      primaryChannel: values.primaryChannel,
      phone: values.phone || undefined,
      city: values.city || undefined,
      tags: values.tag ? [values.tag] : ['Nuevo'],
      subscribed: true,
      within24hWindow: true,
      lastActiveLabel: 'Ahora',
    });
    reset();
    setModalOpen(false);
    toast.success('Cliente agregado a tu lista.');
  };

  return (
    <div className="space-y-4">
      {/* Barra superior de filtros */}
      <Card padding="sm" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={globalFilter}
              onChange={(e) => setGlobalFilter(e.target.value)}
              placeholder="Buscar por nombre o usuario..."
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {(['all', 'instagram', 'whatsapp', 'facebook', 'tiktok'] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => setChannelFilter(ch)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  channelFilter === ch
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-background border border-border text-muted-foreground'
                }`}
              >
                {ch === 'all' ? 'Todos' : ch === 'instagram' ? 'Instagram' : ch === 'whatsapp' ? 'WhatsApp' : ch === 'facebook' ? 'Facebook' : 'TikTok'}
              </button>
            ))}
          </div>
        </div>

        <Button variant="accent" size="sm" onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" />
          <span>Nuevo cliente</span>
        </Button>
      </Card>

      {/* Vista Tarjetas en Móvil vs TanStack Table en Desktop */}
      {isMobile ? (
        <div className="space-y-2.5">
          {table.getRowModel().rows.map((row) => {
            const ct = row.original;
            return (
              <Card key={ct.id} padding="sm" className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-10 h-10 rounded-xl bg-secondary text-primary font-bold text-xs flex items-center justify-center shrink-0">
                      {ct.avatarInitials}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{ct.fullName}</div>
                      <div className="text-xs text-muted-foreground truncate">{ct.handle}</div>
                    </div>
                  </div>
                  <ChannelBadge channel={ct.primaryChannel} compact />
                </div>
                <div className="flex flex-wrap gap-1">
                  {ct.tags.map((t) => (
                    <Badge key={t} tone="soft">
                      {t}
                    </Badge>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <span className="text-[11px] text-muted-foreground">{ct.lastActiveLabel}</span>
                  <Button variant="secondary" size="sm" onClick={onOpenChat}>
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Escribir</span>
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id} className="border-b border-border bg-background/60">
                    {hg.headers.map((header) => (
                      <th
                        key={header.id}
                        className="px-4 py-3 text-xs font-bold text-muted-foreground uppercase tracking-wider"
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-border">
                {table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="hover:bg-background/50 transition">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-4 py-3">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginación */}
          <div className="px-4 py-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Mostrando {table.getRowModel().rows.length} de {filteredData.length} clientes
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                disabled={!table.getCanPreviousPage()}
                onClick={() => table.previousPage()}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <span className="font-mono font-semibold px-2">
                {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={!table.getCanNextPage()}
                onClick={() => table.nextPage()}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Modal Nuevo Cliente */}
      <ModalDialog
        open={modalOpen}
        title="Agregar cliente"
        subtitle="Guarda los datos de un cliente para escribirle cuando quieras"
        onClose={() => setModalOpen(false)}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancelar
            </Button>
            <Button variant="accent" onClick={handleSubmit(onAddContact)}>
              Guardar cliente
            </Button>
          </>
        }
      >
        <form className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">1. Nombre completo</label>
            <Input placeholder="Ej. Elena Martínez" {...register('fullName')} />
            {errors.fullName && <p className="text-xs text-destructive mt-1">{errors.fullName.message}</p>}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">2. Usuario o teléfono</label>
            <Input placeholder="Ej. @elenamartinez" {...register('handle')} />
            {errors.handle && <p className="text-xs text-destructive mt-1">{errors.handle.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">3. Red principal</label>
              <select
                {...register('primaryChannel')}
                className="w-full h-10 rounded-xl bg-background border border-border px-3 text-sm text-foreground focus:outline-none focus:border-primary"
              >
                <option value="instagram">Instagram</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="facebook">Facebook</option>
                <option value="tiktok">TikTok</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">4. Ciudad</label>
              <Input placeholder="Caracas" {...register('city')} />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">5. Etiqueta inicial</label>
            <Input placeholder="Interesado, VIP, Delivery..." {...register('tag')} />
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
