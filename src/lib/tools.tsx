"use client";

import React from 'react';
import { Home } from 'lucide-react';
import { CATALOGO_HERRAMIENTAS, getToolHref } from '@/lib/catalogo';
import { ToolIcon } from '@/components/ToolIcon';
import { ToolRegistry } from '@/components/ToolRegistry';

export interface Tool {
  id: string;
  name: string;
  slug: string;
  href: string;
  icon: React.ReactNode;
  component: React.ComponentType<any>;
}

/**
 * Registro legacy derivado de `CATALOGO_HERRAMIENTAS` (fuente única de verdad).
 * Conserva compatibilidad con identificadores anteriores (incluyendo `rentaQuinta` -> `renta`).
 */
export const tools: Tool[] = [
  {
    id: 'dashboard',
    name: 'Inicio',
    slug: '',
    href: '/',
    icon: <Home className="w-4 h-4" aria-hidden={true} />,
    component: () => null,
  },
  ...CATALOGO_HERRAMIENTAS.map(item => ({
    id: item.id,
    name: item.name,
    slug: item.slug,
    href: getToolHref(item.id),
    icon: <ToolIcon name={item.iconName} className="w-4 h-4" />,
    component: () => <ToolRegistry toolId={item.id} />,
  })),
];
