// Fecha y hora: 2026-11-29 08:21:00-04:00
// Barra lateral izquierda de Nodos para el lienzo ManyChat: Muestra todos los nodos disponibles con icono, información y soporte Drag & Drop o clic directo para agregar

import React, { useState } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Plus,
  GripVertical,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  NODE_TYPE_CATALOG,
  type FlowNodeType,
} from '@aiposts/core';
import { Badge, Input } from '@/components/ui/Primitives';
import { getNodeIcon, NODE_ACCENT_BAR } from './BotNodeCard';

interface BotNodePaletteProps {
  onAddNode: (type: FlowNodeType) => void;
  className?: string;
}

const CATEGORY_TABS = [
  { id: 'all', label: 'Todos' },
  { id: 'Comunicación', label: 'Chat & IA' },
  { id: 'Lógica y Datos', label: 'Datos & Lógica' },
  { id: 'Ventas y Catálogo', label: 'Ventas' },
  { id: 'Flujo y Equipo', label: 'Flujo' },
] as const;

export const BotNodePalette: React.FC<BotNodePaletteProps> = ({
  onAddNode,
  className = '',
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const filteredNodes = NODE_TYPE_CATALOG.filter((entry) => {
    const matchesCategory =
      selectedCategory === 'all' || entry.category === selectedCategory;
    const matchesSearch =
      entry.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      entry.shortBadge.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleDragStart = (
    event: React.DragEvent<HTMLDivElement>,
    nodeType: FlowNodeType
  ) => {
    event.dataTransfer.setData('application/reactflow/type', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  if (collapsed) {
    return (
      <div
        className={`w-12 bg-card border border-border rounded-2xl flex flex-col items-center py-3 space-y-3 transition-all shrink-0 h-[640px] xl:h-[680px] ${className}`}
      >
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="p-1.5 rounded-xl hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
          title="Expandir barra de nodos"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        <div className="w-6 h-px bg-border my-1" />

        <div className="flex-1 overflow-y-auto space-y-2.5 px-1 py-1 no-scrollbar">
          {NODE_TYPE_CATALOG.map((entry) => {
            const Icon = getNodeIcon(entry.type);
            return (
              <div
                key={entry.type}
                draggable
                onDragStart={(e) => handleDragStart(e, entry.type)}
                onClick={() => onAddNode(entry.type)}
                className="w-8 h-8 rounded-xl bg-background border border-border hover:border-primary flex items-center justify-center cursor-grab active:cursor-grabbing hover:scale-105 transition shadow-xs group relative"
                title={`${entry.label}: clic o arrastrar al lienzo`}
              >
                <Icon className="w-4 h-4 text-primary" />
                <span className="absolute left-10 ml-1 px-2 py-1 rounded-md bg-popover text-popover-foreground text-[10px] font-bold whitespace-nowrap shadow-md opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto transition z-50">
                  {entry.shortBadge}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <aside
      className={`w-64 sm:w-72 bg-card border border-border rounded-2xl flex flex-col h-[640px] xl:h-[680px] overflow-hidden shrink-0 shadow-sm transition-all ${className}`}
    >
      {/* Cabecera de la Paleta */}
      <div className="p-3 border-b border-border space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-primary/20 text-primary flex items-center justify-center">
              <Layers className="w-3.5 h-3.5" />
            </div>
            <div>
              <h3 className="text-xs font-bold font-display text-foreground">
                Nodos Disponibles
              </h3>
              <p className="text-[10px] text-muted-foreground">
                Clic o arrastra al lienzo
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="p-1 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition cursor-pointer"
            title="Contraer barra"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Buscador de nodos */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar nodo..."
            className="h-8 pl-8 text-xs bg-background"
          />
        </div>

        {/* Pestañas de categorías */}
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedCategory(tab.id)}
              className={`px-2 py-1 rounded-lg text-[10px] font-bold whitespace-nowrap transition cursor-pointer ${
                selectedCategory === tab.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-background text-muted-foreground hover:text-foreground border border-border/80'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista de Nodos */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
        {filteredNodes.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-xs">
            No se encontraron nodos coincidentes.
          </div>
        ) : (
          filteredNodes.map((entry) => {
            const Icon = getNodeIcon(entry.type);
            const accentBar = NODE_ACCENT_BAR[entry.type] ?? 'bg-primary';

            return (
              <div
                key={entry.type}
                draggable
                onDragStart={(e) => handleDragStart(e, entry.type)}
                onClick={() => onAddNode(entry.type)}
                className="group relative p-2.5 rounded-xl bg-background border border-border/90 hover:border-primary hover:shadow-xs transition cursor-grab active:cursor-grabbing flex items-start gap-2.5 select-none"
              >
                {/* Barra de acento visual */}
                <div
                  className={`w-1 h-8 rounded-full ${accentBar} shrink-0 mt-0.5`}
                />

                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Icon className="w-3.5 h-3.5 text-primary shrink-0" />
                      <span className="text-xs font-bold text-foreground truncate">
                        {entry.label}
                      </span>
                    </div>
                    <Badge tone="lila" className="text-[9px] px-1 py-0 shrink-0">
                      {entry.shortBadge}
                    </Badge>
                  </div>
                  <p className="text-[10px] text-muted-foreground leading-snug line-clamp-2">
                    {entry.description}
                  </p>
                </div>

                {/* Botón flotante para agregar con 1 clic */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onAddNode(entry.type);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition p-1 rounded-lg bg-primary text-primary-foreground shrink-0 shadow-xs cursor-pointer"
                  title="Agregar al lienzo"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            );
          })
        )}
      </div>

      {/* Pie informativo */}
      <div className="p-2 border-t border-border bg-muted/30 flex items-center justify-between text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <GripVertical className="w-3 h-3" /> Arrastra o toca (+)
        </span>
        <span className="flex items-center gap-1 font-semibold text-primary">
          <Sparkles className="w-3 h-3" /> {filteredNodes.length} nodos
        </span>
      </div>
    </aside>
  );
};
