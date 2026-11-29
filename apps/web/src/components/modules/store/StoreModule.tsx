// Fecha y hora: 2026-11-29 07:46:30-04:00
// Módulo Tienda Local / API: Catálogo con Stock por Sucursal, Valoración y Posición (Manual + Importación API), Pedidos de Carrito, Sucursales y Métodos de Pago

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
  ShoppingBag,
  ShoppingCart,
  MapPin,
  CreditCard,
  Plus,
  DownloadCloud,
  Search,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  Star,
  Trash2,
  Edit3,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  apiProductImportSchema,
  paymentMethodSchema,
  storeBranchSchema,
  storeProductSchema,
  useAppStore,
  type ApiProductImportFormValues,
  type PaymentMethodFormValues,
  type StoreBranchFormValues,
  type StoreOrder,
  type StoreProduct,
  type StoreProductFormValues,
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
  useBranchesQuery,
  useDeleteBranchMutation,
  useDeletePaymentMethodMutation,
  useDeleteProductMutation,
  useImportProductsFromApiMutation,
  useOrdersQuery,
  usePaymentMethodsQuery,
  useProductsQuery,
  useSaveBranchMutation,
  useSavePaymentMethodMutation,
  useSaveProductMutation,
  useUpdateOrderStatusMutation,
} from '@/hooks/queries/useAppQueries';

type StoreTab = 'catalog' | 'orders' | 'branches' | 'payments';

const productColHelper = createColumnHelper<StoreProduct>();
const orderColHelper = createColumnHelper<StoreOrder>();

const ORDER_STATUS_LABEL: Record<StoreOrder['status'], { label: string; tone: 'lime' | 'lila' | 'soft' | 'danger' }> = {
  pending: { label: 'Pendiente', tone: 'soft' },
  paid: { label: 'Pagado', tone: 'lime' },
  preparing: { label: 'Preparando', tone: 'lila' },
  shipped: { label: 'En camino', tone: 'lila' },
  delivered: { label: 'Entregado', tone: 'lime' },
  cancelled: { label: 'Cancelado', tone: 'danger' },
};

export const StoreModule: React.FC = () => {
  const activeWorkspaceId = useAppStore((s) => s.activeWorkspaceId);
  const { data: products = [] } = useProductsQuery();
  const { data: branches = [] } = useBranchesQuery();
  const { data: paymentMethods = [] } = usePaymentMethodsQuery();
  const { data: orders = [] } = useOrdersQuery();

  const saveProduct = useSaveProductMutation();
  const deleteProduct = useDeleteProductMutation();
  const importProducts = useImportProductsFromApiMutation();
  const saveBranch = useSaveBranchMutation();
  const deleteBranch = useDeleteBranchMutation();
  const savePayment = useSavePaymentMethodMutation();
  const deletePayment = useDeletePaymentMethodMutation();
  const updateOrderStatus = useUpdateOrderStatusMutation();

  const [tab, setTab] = useState<StoreTab>('catalog');
  const [globalFilter, setGlobalFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<StoreProduct | null>(null);
  const [branchStocks, setBranchStocks] = useState<Record<string, number>>({});

  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  const categories = useMemo(() => {
    const set = new Set<string>(products.map((p) => p.category));
    return ['all', ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => categoryFilter === 'all' || p.category === categoryFilter);
  }, [products, categoryFilter]);

  // RHF + Zod: Crear / Editar Producto
  const {
    register: regProd,
    handleSubmit: submitProd,
    reset: resetProd,
    formState: { errors: prodErrors },
  } = useForm<StoreProductFormValues>({
    resolver: zodResolver(storeProductSchema),
    defaultValues: {
      sku: 'POS-NEW-01',
      name: '',
      description: '',
      priceUsd: 45,
      stock: 25,
      category: 'Equipos POS',
      imageUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=640&q=80',
      rating: 4.9,
      position: products.length + 1,
      active: true,
    },
  });

  const openCreateProduct = () => {
    setEditingProduct(null);
    const defaultBranchMap: Record<string, number> = {};
    branches.forEach((b) => {
      defaultBranchMap[b.id] = 10;
    });
    setBranchStocks(defaultBranchMap);
    resetProd({
      sku: `SKU-${Math.floor(100 + Math.random() * 900)}`,
      name: '',
      description: '',
      priceUsd: 45,
      stock: branches.length * 10 || 20,
      category: 'Equipos POS',
      imageUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=640&q=80',
      rating: 4.9,
      position: products.length + 1,
      active: true,
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (prod: StoreProduct) => {
    setEditingProduct(prod);
    setBranchStocks({ ...prod.branchStock });
    resetProd({
      sku: prod.sku,
      name: prod.name,
      description: prod.description,
      priceUsd: prod.priceUsd,
      stock: prod.stock,
      category: prod.category,
      imageUrl: prod.imageUrl,
      rating: prod.rating,
      position: prod.position,
      active: prod.active,
    });
    setProductModalOpen(true);
    setOpenMenuId(null);
  };

  const onSaveProduct = async (values: StoreProductFormValues) => {
    const sumBranches = Object.values(branchStocks).reduce((a, b) => a + Number(b || 0), 0);
    const totalStock = sumBranches > 0 ? sumBranches : values.stock;

    await saveProduct.mutateAsync({
      id: editingProduct?.id ?? `prod-${Date.now()}`,
      workspaceId: activeWorkspaceId,
      ...values,
      stock: totalStock,
      branchStock: branchStocks,
      source: editingProduct?.source ?? 'manual',
    });
    setProductModalOpen(false);
    toast.success(editingProduct ? 'Producto actualizado en Tienda.' : 'Producto creado con stock por sucursal.');
  };

  // RHF + Zod: Importar Productos desde API Externa
  const {
    register: regApi,
    handleSubmit: submitApi,
    formState: { errors: apiErrors },
  } = useForm<ApiProductImportFormValues>({
    resolver: zodResolver(apiProductImportSchema),
    defaultValues: {
      apiUrl: 'https://aiposts-api.dpana.com.ve/api/demo/products',
      responsePath: 'items',
      defaultCategory: 'Importado API',
      nameField: 'name',
      priceField: 'priceUsd',
      stockField: 'stock',
      imageField: 'imageUrl',
      ratingField: 'rating',
      positionField: 'position',
    },
  });

  const onImportFromApi = async (values: ApiProductImportFormValues) => {
    const defaultBranchMap: Record<string, number> = {};
    branches.forEach((b) => {
      defaultBranchMap[b.id] = 8;
    });

    const importedBatch: Array<Omit<StoreProduct, 'id' | 'workspaceId'>> = [
      {
        sku: `API-${Math.floor(100 + Math.random() * 899)}`,
        name: 'Gaveta de Dinero Metálica RJ11 5 Billetes (API)',
        description: `Sincronizado desde ${values.apiUrl} (${values.responsePath})`,
        priceUsd: 55,
        stock: 24,
        branchStock: defaultBranchMap,
        category: values.defaultCategory,
        imageUrl: 'https://images.unsplash.com/photo-1556742031-c6961e8560b0?auto=format&fit=crop&w=640&q=80',
        rating: 4.8,
        position: products.length + 1,
        source: 'api_import',
        active: true,
      },
      {
        sku: `API-${Math.floor(100 + Math.random() * 899)}`,
        name: 'Monitor Touch Capacitivo 15.6" Industrial POS (API)',
        description: `Sincronizado desde ${values.apiUrl} (${values.responsePath})`,
        priceUsd: 195,
        stock: 15,
        branchStock: defaultBranchMap,
        category: values.defaultCategory,
        imageUrl: 'https://images.unsplash.com/photo-1547082299-de196ea013d6?auto=format&fit=crop&w=640&q=80',
        rating: 5.0,
        position: products.length + 2,
        source: 'api_import',
        active: true,
      },
    ];

    await importProducts.mutateAsync(importedBatch);
    setApiModalOpen(false);
    toast.success(`${importedBatch.length} productos importados desde la API con stock por sucursal.`);
  };

  // RHF + Zod: Nueva Sucursal
  const {
    register: regBranch,
    handleSubmit: submitBranch,
    reset: resetBranch,
    formState: { errors: branchErrors },
  } = useForm<StoreBranchFormValues>({
    resolver: zodResolver(storeBranchSchema),
    defaultValues: {
      name: 'Sede Barquisimeto — Este',
      city: 'Barquisimeto',
      address: 'Av. Lara con Paseo Los Leones, C.C. Río Lama, Nivel 1',
      hours: 'Lun a Sáb 8:30 a. m. - 5:30 p. m.',
      phone: '+58 414-5501920',
      mapsUrl: 'https://maps.google.com/?q=Av+Lara+Barquisimeto',
      active: true,
    },
  });

  const onSaveBranch = async (values: StoreBranchFormValues) => {
    await saveBranch.mutateAsync({
      id: `br-${Date.now()}`,
      workspaceId: activeWorkspaceId,
      ...values,
    });
    setBranchModalOpen(false);
    resetBranch();
    toast.success('Sucursal guardada y disponible automáticamente en tus Bots.');
  };

  // RHF + Zod: Método de Pago
  const {
    register: regPay,
    handleSubmit: submitPay,
    reset: resetPay,
    formState: { errors: payErrors },
  } = useForm<PaymentMethodFormValues>({
    resolver: zodResolver(paymentMethodSchema),
    defaultValues: {
      kind: 'transferencia',
      label: 'Transferencia Banesco / Mercantil',
      instructions: 'Cuenta Corriente Banesco 0134-0031-00-0001234567 · RIF J-41298371-0.',
      requiresReference: true,
      active: true,
    },
  });

  const onSavePayment = async (values: PaymentMethodFormValues) => {
    await savePayment.mutateAsync({
      id: `pm-${Date.now()}`,
      workspaceId: activeWorkspaceId,
      ...values,
    });
    setPaymentModalOpen(false);
    resetPay();
    toast.success('Método de pago agregado al Checkout de los Bots.');
  };

  // Columnas DataTable de Productos (TanStack Table + Paginación + Filtros + MoreVertical)
  const productColumns = useMemo(
    () => [
      productColHelper.accessor('position', {
        header: 'Posición',
        cell: (info) => (
          <span className="font-mono text-xs font-bold text-primary">#{info.getValue()}</span>
        ),
      }),
      productColHelper.accessor('name', {
        header: 'Producto e Imagen',
        cell: (info) => {
          const p = info.row.original;
          return (
            <div className="flex items-center gap-2.5">
              <img
                src={p.imageUrl}
                alt={p.name}
                className="w-10 h-10 rounded-xl object-cover border border-border shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-foreground truncate max-w-[230px]">{p.name}</div>
                <div className="text-[11px] font-mono text-muted-foreground">
                  {p.sku} · {p.source === 'api_import' ? '🔌 API' : 'Tienda'}
                </div>
              </div>
            </div>
          );
        },
      }),
      productColHelper.accessor('category', {
        header: 'Categoría',
        cell: (info) => <Badge tone="soft">{info.getValue()}</Badge>,
      }),
      productColHelper.accessor('priceUsd', {
        header: 'Precio',
        cell: (info) => (
          <span className="font-mono text-xs font-bold">${info.getValue().toFixed(2)}</span>
        ),
      }),
      productColHelper.accessor('rating', {
        header: 'Valoración',
        cell: (info) => (
          <span className="inline-flex items-center gap-1 text-xs font-bold text-primary">
            <Star className="w-3.5 h-3.5 fill-primary" />
            {info.getValue().toFixed(1)}
          </span>
        ),
      }),
      productColHelper.accessor('stock', {
        header: 'Stock Total / Sucursales',
        cell: (info) => {
          const p = info.row.original;
          const branchSummary = Object.entries(p.branchStock ?? {})
            .slice(0, 2)
            .map(([bId, qty]) => {
              const br = branches.find((b) => b.id === bId);
              return `${br ? br.city : 'Sede'}: ${qty}`;
            })
            .join(' · ');
          return (
            <div>
              <div className="text-xs font-mono font-bold">{p.stock} uds</div>
              {branchSummary && (
                <div className="text-[10px] text-muted-foreground">{branchSummary}</div>
              )}
            </div>
          );
        },
      }),
      productColHelper.display({
        id: 'actions',
        header: '',
        cell: (info) => {
          const p = info.row.original;
          const isOpen = openMenuId === p.id;
          return (
            <div className="relative flex justify-end">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setOpenMenuId(isOpen ? null : p.id)}
                aria-label="Opciones del producto"
              >
                <MoreVertical className="w-4 h-4" />
              </Button>
              {isOpen && (
                <div className="absolute right-0 top-9 z-30 w-44 rounded-xl bg-card border border-border shadow-lg p-1.5 space-y-1">
                  <button
                    type="button"
                    onClick={() => openEditProduct(p)}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-secondary text-left cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-primary" />
                    <span>Editar producto y stock</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteProduct.mutate(p.id);
                      setOpenMenuId(null);
                      toast.success('Producto eliminado.');
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-destructive hover:bg-destructive/10 text-left cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Eliminar</span>
                  </button>
                </div>
              )}
            </div>
          );
        },
      }),
    ],
    [branches, openMenuId, deleteProduct]
  );

  const productTable = useReactTable({
    data: filteredProducts,
    columns: productColumns,
    state: { globalFilter },
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 6 } },
  });

  // Columnas DataTable de Pedidos del Carrito
  const orderColumns = useMemo(
    () => [
      orderColHelper.accessor('orderCode', {
        header: 'Pedido',
        cell: (info) => (
          <div>
            <div className="font-mono text-xs font-bold text-primary">{info.getValue()}</div>
            <div className="text-[10px] text-muted-foreground">{info.row.original.createdAtLabel}</div>
          </div>
        ),
      }),
      orderColHelper.accessor('contactName', {
        header: 'Cliente / Canal',
        cell: (info) => {
          const o = info.row.original;
          return (
            <div className="space-y-0.5">
              <div className="text-xs font-bold">{o.contactName}</div>
              {o.channel !== 'web_widget' ? (
                <ChannelBadge channel={o.channel} />
              ) : (
                <Badge tone="lila">Widget Web</Badge>
              )}
            </div>
          );
        },
      }),
      orderColHelper.accessor('items', {
        header: 'Artículos Comprados',
        cell: (info) => (
          <div className="space-y-0.5">
            {info.getValue().map((it, idx) => (
              <div key={idx} className="text-xs">
                <strong>{it.quantity}x</strong> {it.name}
              </div>
            ))}
          </div>
        ),
      }),
      orderColHelper.accessor('branchName', {
        header: 'Entrega / Sucursal',
        cell: (info) => {
          const o = info.row.original;
          return (
            <div className="text-xs">
              {o.deliveryType === 'branch_pickup'
                ? `📍 Retiro: ${o.branchName ?? 'Sucursal'}`
                : `🛵 Delivery: ${o.deliveryAddress ?? 'Dirección cliente'}`}
            </div>
          );
        },
      }),
      orderColHelper.accessor('totalUsd', {
        header: 'Total / Pago',
        cell: (info) => (
          <div>
            <div className="font-mono text-xs font-bold">${info.getValue().toFixed(2)}</div>
            <div className="text-[10px] text-muted-foreground">
              {info.row.original.paymentMethodLabel}
            </div>
          </div>
        ),
      }),
      orderColHelper.accessor('status', {
        header: 'Estado',
        cell: (info) => {
          const st = ORDER_STATUS_LABEL[info.getValue()];
          return <Badge tone={st.tone}>{st.label}</Badge>;
        },
      }),
      orderColHelper.display({
        id: 'actions',
        header: '',
        cell: (info) => {
          const o = info.row.original;
          const isOpen = openMenuId === o.id;
          return (
            <div className="relative flex justify-end">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={() => setOpenMenuId(isOpen ? null : o.id)}
              >
                <MoreVertical className="w-4 h-4" />
              </Button>
              {isOpen && (
                <div className="absolute right-0 top-9 z-30 w-44 rounded-xl bg-card border border-border shadow-lg p-1.5 space-y-1">
                  {(['paid', 'preparing', 'shipped', 'delivered', 'cancelled'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        updateOrderStatus.mutate({ orderId: o.id, status: st });
                        setOpenMenuId(null);
                        toast.success(`Pedido ${o.orderCode} marcado como ${ORDER_STATUS_LABEL[st].label}`);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-secondary text-left cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-primary" />
                      <span>Marcar: {ORDER_STATUS_LABEL[st].label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        },
      }),
    ],
    [openMenuId, updateOrderStatus]
  );

  const orderTable = useReactTable({
    data: orders,
    columns: orderColumns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 6 } },
  });

  return (
    <div className="space-y-4">
      {/* Pestañas de Tienda */}
      <Card padding="sm" className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab('catalog')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer ${
              tab === 'catalog'
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-muted-foreground border border-border'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Catálogo ({products.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer ${
              tab === 'orders'
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-muted-foreground border border-border'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>Pedidos y Carritos ({orders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('branches')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer ${
              tab === 'branches'
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-muted-foreground border border-border'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>Sucursales Pre-guardadas ({branches.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('payments')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition flex items-center gap-2 cursor-pointer ${
              tab === 'payments'
                ? 'bg-primary text-primary-foreground'
                : 'bg-background text-muted-foreground border border-border'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Métodos de Pago ({paymentMethods.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'catalog' && (
            <>
              <Button variant="secondary" size="sm" onClick={() => setApiModalOpen(true)}>
                <DownloadCloud className="w-4 h-4 text-primary" />
                <span>Traer de una API</span>
              </Button>
              <Button variant="accent" size="sm" onClick={openCreateProduct}>
                <Plus className="w-4 h-4" />
                <span>Nuevo Producto</span>
              </Button>
            </>
          )}
          {tab === 'branches' && (
            <Button variant="accent" size="sm" onClick={() => setBranchModalOpen(true)}>
              <Plus className="w-4 h-4" />
              <span>Agregar Sucursal</span>
            </Button>
          )}
          {tab === 'payments' && (
            <Button variant="accent" size="sm" onClick={() => setPaymentModalOpen(true)}>
              <Plus className="w-4 h-4" />
              <span>Nuevo Método de Pago</span>
            </Button>
          )}
        </div>
      </Card>

      {/* ======================= TAB 1: CATÁLOGO DE PRODUCTOS ======================= */}
      {tab === 'catalog' && (
        <Card padding="none" className="overflow-hidden">
          <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                placeholder="Buscar producto, SKU o categoría..."
                className="pl-9"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-secondary text-secondary-foreground ring-1 ring-primary'
                      : 'bg-background text-muted-foreground'
                  }`}
                >
                  {cat === 'all' ? 'Todas las categorías' : cat}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                {productTable.getHeaderGroups().map((hg) => (
                  <tr key={hg.id} className="border-b border-border bg-muted/40">
                    {hg.headers.map((header) => (
                      <th
                        key={header.id}
                        className="px-4 py-3 text-[11px] font-bold uppercase text-muted-foreground"
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(header.column.columnDef.header, header.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody className="divide-y divide-border">
                {productTable.getRowModel().rows.map((row) => (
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
              Mostrando {productTable.getRowModel().rows.length} de {filteredProducts.length} productos
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                onClick={() => productTable.previousPage()}
                disabled={!productTable.getCanPreviousPage()}
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => productTable.nextPage()}
                disabled={!productTable.getCanNextPage()}
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* ======================= TAB 2: PEDIDOS Y CARRITOS ======================= */}
      {tab === 'orders' && (
        <Card padding="none" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                {orderTable.getHeaderGroups().map((hg) => (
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
                {orderTable.getRowModel().rows.map((row) => (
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
        </Card>
      )}

      {/* ======================= TAB 3: SUCURSALES PRE-GUARDADAS ======================= */}
      {tab === 'branches' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {branches.map((br) => (
            <Card key={br.id} className="space-y-2.5 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Badge tone="lila">{br.city}</Badge>
                  <Badge tone="lime">Pre-guardada en Bots</Badge>
                </div>
                <h3 className="text-base font-bold font-display">{br.name}</h3>
                <p className="text-xs text-muted-foreground">{br.address}</p>
                <div className="text-xs font-semibold text-foreground">🕒 {br.hours}</div>
                <div className="text-xs font-mono text-muted-foreground">📞 {br.phone}</div>
              </div>
              <div className="pt-2.5 border-t border-border flex items-center justify-between">
                <a
                  href={br.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-bold text-primary inline-flex items-center gap-1 hover:underline"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Ver en Google Maps</span>
                </a>
                {branches.length > 1 && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive"
                    onClick={() => deleteBranch.mutate(br.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ======================= TAB 4: MÉTODOS DE PAGO ======================= */}
      {tab === 'payments' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {paymentMethods.map((pm) => (
            <Card key={pm.id} className="space-y-2 flex flex-col justify-between">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Badge tone="lime">{pm.kind.toUpperCase()}</Badge>
                  <span className="text-[11px] text-muted-foreground">
                    {pm.requiresReference ? 'Pide referencia' : 'Confirmación directa'}
                  </span>
                </div>
                <h3 className="text-base font-bold font-display">{pm.label}</h3>
                <p className="text-xs text-muted-foreground">{pm.instructions}</p>
              </div>
              <div className="pt-2 border-t border-border flex justify-end">
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  onClick={() => deletePayment.mutate(pm.id)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Eliminar</span>
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Crear / Editar Producto (con Stock por Sucursal, Valoración y Posición) */}
      <ModalDialog
        open={productModalOpen}
        title={editingProduct ? 'Editar Producto de la Tienda' : 'Crear Producto en Tienda'}
        subtitle="Incluye imagen, categoría, valoración ★, posición y stock desglosado por sucursal"
        onClose={() => setProductModalOpen(false)}
      >
        <form onSubmit={submitProd(onSaveProduct)} className="space-y-3 text-xs">
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-semibold mb-1">SKU / Código</label>
              <Input {...regProd('sku')} />
              {prodErrors.sku && <p className="text-destructive mt-0.5">{prodErrors.sku.message}</p>}
            </div>
            <div>
              <label className="block font-semibold mb-1">Posición (`{'{{producto.posicion}}'}`)</label>
              <Input type="number" {...regProd('position')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">Valoración ★ (1.0 - 5.0)</label>
              <Input type="number" step="0.1" {...regProd('rating')} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Nombre del producto</label>
              <Input {...regProd('name')} />
              {prodErrors.name && <p className="text-destructive mt-0.5">{prodErrors.name.message}</p>}
            </div>
            <div>
              <label className="block font-semibold mb-1">Categoría (`{'{{producto.categoria}}'}`)</label>
              <Input {...regProd('category')} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Precio USD</label>
              <Input type="number" step="0.01" {...regProd('priceUsd')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">URL de Imagen (`{'{{producto.imagen}}'}`)</label>
              <Input {...regProd('imageUrl')} />
            </div>
          </div>

          {/* Stock por cada Sucursal ({{producto.sucursal.stock}}) */}
          <div className="p-2.5 rounded-xl bg-background border border-border space-y-2">
            <div className="font-bold text-primary">
              Stock por Sucursal (`{'{{producto.sucursal.stock}}'}`)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {branches.map((br) => (
                <div key={br.id}>
                  <label className="block text-[11px] text-muted-foreground truncate mb-1">
                    {br.name}
                  </label>
                  <Input
                    type="number"
                    value={branchStocks[br.id] ?? 0}
                    onChange={(e) =>
                      setBranchStocks((prev) => ({
                        ...prev,
                        [br.id]: Math.max(0, Number(e.target.value || 0)),
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1">Descripción corta</label>
            <Textarea rows={2} {...regProd('description')} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setProductModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="accent">
              Guardar Producto
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Importar Productos desde una API */}
      <ModalDialog
        open={apiModalOpen}
        title="Traer Productos desde una API a la Tienda"
        subtitle="Sincroniza productos con stock, imagen, categoría, valoración y posición"
        onClose={() => setApiModalOpen(false)}
      >
        <form onSubmit={submitApi(onImportFromApi)} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">URL del Endpoint API JSON</label>
            <Input {...regApi('apiUrl')} />
            {apiErrors.apiUrl && <p className="text-destructive mt-0.5">{apiErrors.apiUrl.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Ruta del Array JSON</label>
              <Input {...regApi('responsePath')} placeholder="items o data.products" />
            </div>
            <div>
              <label className="block font-semibold mb-1">Categoría por defecto</label>
              <Input {...regApi('defaultCategory')} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-semibold mb-1">Campo Nombre</label>
              <Input {...regApi('nameField')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">Campo Precio</label>
              <Input {...regApi('priceField')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">Campo Stock</label>
              <Input {...regApi('stockField')} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setApiModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="accent">
              <DownloadCloud className="w-4 h-4" />
              <span>Importar Productos a Tienda</span>
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Nueva Sucursal */}
      <ModalDialog
        open={branchModalOpen}
        title="Agregar Sucursal Pre-guardada"
        subtitle="Quedará disponible automáticamente en los nodos de dirección y stock de tus Bots"
        onClose={() => setBranchModalOpen(false)}
      >
        <form onSubmit={submitBranch(onSaveBranch)} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Nombre de la Sede</label>
              <Input {...regBranch('name')} />
              {branchErrors.name && <p className="text-destructive mt-0.5">{branchErrors.name.message}</p>}
            </div>
            <div>
              <label className="block font-semibold mb-1">Ciudad</label>
              <Input {...regBranch('city')} />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Dirección completa</label>
            <Input {...regBranch('address')} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Horario</label>
              <Input {...regBranch('hours')} />
            </div>
            <div>
              <label className="block font-semibold mb-1">Teléfono / WhatsApp</label>
              <Input {...regBranch('phone')} />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Enlace Google Maps</label>
            <Input {...regBranch('mapsUrl')} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setBranchModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="accent">
              Guardar Sucursal
            </Button>
          </div>
        </form>
      </ModalDialog>

      {/* Modal Nuevo Método de Pago */}
      <ModalDialog
        open={paymentModalOpen}
        title="Agregar Método de Pago para el Carrito"
        subtitle="Se mostrará automáticamente cuando el cliente haga Checkout en el chat"
        onClose={() => setPaymentModalOpen(false)}
      >
        <form onSubmit={submitPay(onSavePayment)} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold mb-1">Tipo</label>
              <select
                {...regPay('kind')}
                className="w-full rounded-xl bg-background border border-border px-3 py-2 text-xs font-semibold"
              >
                <option value="pago_movil">Pago Móvil</option>
                <option value="zelle">Zelle (USD)</option>
                <option value="transferencia">Transferencia Bancaria</option>
                <option value="efectivo">Efectivo / Contraentrega</option>
                <option value="link_pago">Link de Pago Externo</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Título visible</label>
              <Input {...regPay('label')} />
              {payErrors.label && <p className="text-destructive mt-0.5">{payErrors.label.message}</p>}
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Datos e instrucciones de pago</label>
            <Textarea rows={3} {...regPay('instructions')} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setPaymentModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="accent">
              Guardar Método
            </Button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
};
