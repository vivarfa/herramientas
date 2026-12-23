"use client";

import React, { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { recordRecentTool } from './HomeDirectory';

function ToolLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-xl border border-border bg-card p-6 space-y-3 min-h-[560px] sm:min-h-[420px]"
    >
      <p className="text-sm font-semibold text-foreground">Cargando herramienta interactiva...</p>
      <div className="h-10 w-full rounded-md bg-muted/60" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="h-12 rounded-md bg-muted/50" />
        <div className="h-12 rounded-md bg-muted/50" />
      </div>
      <div className="h-24 w-full rounded-md bg-muted/40" />
    </div>
  );
}

const REGISTRY: Record<string, React.ComponentType> = {
  igv: dynamic(() => import('@/tools/IgvCalculator').then(m => m.IgvCalculator), {
    loading: () => <ToolLoadingFallback />,
  }),
  sire: dynamic(() => import('@/tools/SireAnalyzer').then(m => m.SireAnalyzer), {
    loading: () => <ToolLoadingFallback />,
  }),
  'consulta-ruc-ssco': dynamic(() => import('@/tools/ConsultaRucSsco').then(m => m.ConsultaRucSsco), {
    loading: () => <ToolLoadingFallback />,
  }),
  'validador-cpe': dynamic(() => import('@/tools/ValidadorCpe').then(m => m.ValidadorCpe), {
    loading: () => <ToolLoadingFallback />,
  }),
  'tipo-cambio': dynamic(() => import('@/tools/TipoCambioTool').then(m => m.TipoCambioTool), {
    loading: () => <ToolLoadingFallback />,
  }),
  detracciones: dynamic(() => import('@/tools/DetraccionesCalculator').then(m => m.DetraccionesCalculator), {
    loading: () => <ToolLoadingFallback />,
  }),
  vencimientos: dynamic(() => import('@/tools/VencimientosCronograma').then(m => m.VencimientosCronograma), {
    loading: () => <ToolLoadingFallback />,
  }),
  multas: dynamic(() => import('@/tools/MultasSimulator').then(m => m.MultasSimulator), {
    loading: () => <ToolLoadingFallback />,
  }),
  intereses: dynamic(() => import('@/tools/InteresesMoratoriosCalculator').then(m => m.InteresesMoratoriosCalculator), {
    loading: () => <ToolLoadingFallback />,
  }),
  renta: dynamic(() => import('@/tools/RentaSimulator').then(m => m.RentaSimulator), {
    loading: () => <ToolLoadingFallback />,
  }),
  regimenes: dynamic(() => import('@/tools/RegimenesSimulator').then(m => m.RegimenesSimulator), {
    loading: () => <ToolLoadingFallback />,
  }),
  cts: dynamic(() => import('@/tools/CtsCalculator').then(m => m.CtsCalculator), {
    loading: () => <ToolLoadingFallback />,
  }),
  gratificaciones: dynamic(() => import('@/tools/GratificacionesCalculator').then(m => m.GratificacionesCalculator), {
    loading: () => <ToolLoadingFallback />,
  }),
  vacaciones: dynamic(() => import('@/tools/VacacionesCalculator').then(m => m.VacacionesCalculator), {
    loading: () => <ToolLoadingFallback />,
  }),
  liquidacion: dynamic(() => import('@/tools/LiquidacionBeneficiosCalculator').then(m => m.LiquidacionBeneficiosCalculator), {
    loading: () => <ToolLoadingFallback />,
  }),
  asientos: dynamic(() => import('@/tools/AsientosContables').then(m => m.AsientosContables), {
    loading: () => <ToolLoadingFallback />,
  }),
  conversor: dynamic(() => import('@/tools/NumeroALetrasConverter').then(m => m.NumeroALetrasConverter), {
    loading: () => <ToolLoadingFallback />,
  }),
  'conversor-unidades': dynamic(() => import('@/tools/ConversorUnidades').then(m => m.ConversorUnidades), {
    loading: () => <ToolLoadingFallback />,
  }),
  accesos: dynamic(() => import('@/tools/AccesosRapidos').then(m => m.AccesosRapidos), {
    loading: () => <ToolLoadingFallback />,
  }),
  'dashboard-financiero': dynamic(() => import('@/tools/DashboardFinanciero').then(m => m.DashboardFinanciero), {
    loading: () => <ToolLoadingFallback />,
  }),
  'calculadora-prestamos': dynamic(() => import('@/tools/CalculadoraPrestamos'), {
    loading: () => <ToolLoadingFallback />,
  }),
};

export function ToolRegistry({ toolId }: { toolId: string }) {
  useEffect(() => {
    recordRecentTool(toolId);
  }, [toolId]);

  const Component = REGISTRY[toolId];
  if (!Component) {
    return (
      <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
        Herramienta no disponible.
      </div>
    );
  }
  return <Component />;
}
