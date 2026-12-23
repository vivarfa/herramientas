"use client";

import React, { useMemo, useState } from 'react';
import { BookCopy, Plus, Pencil, Trash2, Download, CheckCircle2, AlertTriangle, RotateCcw } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { evaluateSafeArithmetic, sanitizeExcelCell, sanitizeSheetName } from '@/lib/security';
import { formatPEN, parseLocalizedNumber, roundTo } from '@/lib/format';

export interface AsientoLine {
  cuenta: string;
  descripcion: string;
  lado: 'DEBE' | 'HABER';
  formula: string; // admite TOTAL, BASE, IGV y operadores + - * / ()
}

export interface AsientoTemplate {
  id: string;
  nombre: string;
  glosa: string;
  custom?: boolean;
  lineas: AsientoLine[];
}

const DEFAULT_TEMPLATES: AsientoTemplate[] = [
  {
    id: 'compra-gravada',
    nombre: 'Compra de mercadería gravada (IGV)',
    glosa: 'Por la compra de mercadería según comprobante',
    lineas: [
      { cuenta: '6011', descripcion: 'Mercaderías manufacturadas', lado: 'DEBE', formula: 'BASE' },
      { cuenta: '40111', descripcion: 'IGV — Cuenta propia', lado: 'DEBE', formula: 'IGV' },
      { cuenta: '4212', descripcion: 'Facturas por pagar emitidas', lado: 'HABER', formula: 'TOTAL' },
    ],
  },
  {
    id: 'venta-gravada',
    nombre: 'Venta de mercadería gravada (IGV)',
    glosa: 'Por la venta de mercadería según comprobante',
    lineas: [
      { cuenta: '1212', descripcion: 'Facturas por cobrar emitidas', lado: 'DEBE', formula: 'TOTAL' },
      { cuenta: '40111', descripcion: 'IGV — Cuenta propia', lado: 'HABER', formula: 'IGV' },
      { cuenta: '70121', descripcion: 'Venta de mercaderías', lado: 'HABER', formula: 'BASE' },
    ],
  },
  {
    id: 'pago-servicios',
    nombre: 'Pago de servicios (luz, agua, internet)',
    glosa: 'Por el registro de recibo de servicios públicos',
    lineas: [
      { cuenta: '636', descripcion: 'Servicios básicos', lado: 'DEBE', formula: 'BASE' },
      { cuenta: '40111', descripcion: 'IGV — Cuenta propia', lado: 'DEBE', formula: 'IGV' },
      { cuenta: '4212', descripcion: 'Facturas / recibos por pagar', lado: 'HABER', formula: 'TOTAL' },
    ],
  },
  {
    id: 'cobranza-factura',
    nombre: 'Cobranza de factura en banco',
    glosa: 'Por la cobranza de factura con abono en cuenta corriente',
    lineas: [
      { cuenta: '1041', descripcion: 'Cuentas corrientes operativas', lado: 'DEBE', formula: 'TOTAL' },
      { cuenta: '1212', descripcion: 'Facturas por cobrar emitidas', lado: 'HABER', formula: 'TOTAL' },
    ],
  },
];

export function AsientosContables() {
  const [customTemplates, setCustomTemplates] = useLocalStorage<AsientoTemplate[]>('asientos-custom-v2', []);
  const allTemplates = useMemo(() => [...DEFAULT_TEMPLATES, ...customTemplates], [customTemplates]);

  const [selectedId, setSelectedId] = useState(DEFAULT_TEMPLATES[0].id);
  const [totalStr, setTotalStr] = useState('118');
  const [rateStr, setRateStr] = useState('18');

  // Editor de plantillas personalizadas
  const [editing, setEditing] = useState<AsientoTemplate | null>(null);

  const activeTemplate = allTemplates.find(t => t.id === selectedId) ?? allTemplates[0];

  const computed = useMemo(() => {
    const total = Math.max(0, Number.isFinite(parseLocalizedNumber(totalStr)) ? parseLocalizedNumber(totalStr) : 0);
    const rate = Math.max(0, Number.isFinite(parseLocalizedNumber(rateStr)) ? parseLocalizedNumber(rateStr) : 18) / 100;
    const base = rate > 0 ? roundTo(total / (1 + rate), 2) : total;
    const igv = roundTo(total - base, 2);
    const vars = { TOTAL: total, BASE: base, IGV: igv };

    const lines = activeTemplate.lineas.map(l => {
      const val = evaluateSafeArithmetic(l.formula, vars);
      return {
        ...l,
        monto: Number.isFinite(val) ? roundTo(val, 2) : 0,
        error: !Number.isFinite(val),
      };
    });

    const debe = roundTo(lines.filter(l => l.lado === 'DEBE').reduce((a, b) => a + b.monto, 0), 2);
    const haber = roundTo(lines.filter(l => l.lado === 'HABER').reduce((a, b) => a + b.monto, 0), 2);
    const balanced = Math.abs(debe - haber) <= 0.01 && !lines.some(l => l.error);

    return { total, base, igv, lines, debe, haber, balanced };
  }, [activeTemplate, totalStr, rateStr]);

  const handleSaveCustom = () => {
    if (!editing || !editing.nombre.trim()) return;
    setCustomTemplates(prev => {
      const exists = prev.some(p => p.id === editing.id);
      if (exists) return prev.map(p => (p.id === editing.id ? editing : p));
      return [...prev, { ...editing, custom: true }];
    });
    setSelectedId(editing.id);
    setEditing(null);
  };

  const handleDeleteCustom = (id: string) => {
    setCustomTemplates(prev => prev.filter(p => p.id !== id));
    if (selectedId === id) setSelectedId(DEFAULT_TEMPLATES[0].id);
  };

  const handleExportExcel = async () => {
    const XLSX = await import('xlsx');
    const wb = XLSX.utils.book_new();
    const rows: Array<Array<string | number>> = [
      ['Asiento Contable PCGE — BILUZ'],
      ['Plantilla', sanitizeExcelCell(activeTemplate.nombre)],
      ['Glosa', sanitizeExcelCell(activeTemplate.glosa)],
      [],
      ['Cuenta', 'Descripción', 'Debe (S/)', 'Haber (S/)'],
      ...computed.lines.map(l => [
        sanitizeExcelCell(l.cuenta),
        sanitizeExcelCell(l.descripcion),
        l.lado === 'DEBE' ? l.monto : '',
        l.lado === 'HABER' ? l.monto : '',
      ]),
      ['', 'TOTALES', computed.debe, computed.haber],
    ];
    const ws = XLSX.utils.aoa_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, sanitizeSheetName('Asiento'));
    XLSX.writeFile(wb, `BILUZ_Asiento_${activeTemplate.id}.xlsx`);
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <BookCopy className="h-5 w-5 text-primary" aria-hidden />
            Generador de asientos contables PCGE
          </CardTitle>
          <CardDescription>
            Evaluador aritmético seguro (sin ejecución dinámica de código). Variables permitidas: TOTAL, BASE, IGV.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="asiento-tpl">Plantilla</Label>
              <Select value={selectedId} onValueChange={setSelectedId}>
                <SelectTrigger id="asiento-tpl" className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {allTemplates.map(t => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.nombre}{t.custom ? ' (Propia)' : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="asiento-total">Total (S/)</Label>
              <Input id="asiento-total" inputMode="decimal" value={totalStr} onChange={e => setTotalStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="asiento-igv">IGV (%)</Label>
              <Input id="asiento-igv" inputMode="decimal" value={rateStr} onChange={e => setRateStr(e.target.value)} className="h-11 tabular-nums" />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10 gap-1.5"
              onClick={() =>
                setEditing({
                  id: `custom-${Date.now()}`,
                  nombre: 'Nueva plantilla personalizada',
                  glosa: 'Glosa contable',
                  custom: true,
                  lineas: [
                    { cuenta: '639', descripcion: 'Gasto', lado: 'DEBE', formula: 'BASE' },
                    { cuenta: '40111', descripcion: 'IGV', lado: 'DEBE', formula: 'IGV' },
                    { cuenta: '4212', descripcion: 'Por pagar', lado: 'HABER', formula: 'TOTAL' },
                  ],
                })
              }
            >
              <Plus className="h-4 w-4" aria-hidden /> Nueva plantilla
            </Button>

            {activeTemplate.custom ? (
              <>
                <Button type="button" variant="outline" size="sm" className="h-10 gap-1.5" onClick={() => setEditing({ ...activeTemplate, lineas: activeTemplate.lineas.map(l => ({ ...l })) })}>
                  <Pencil className="h-4 w-4" aria-hidden /> Editar plantilla
                </Button>
                <Button type="button" variant="ghost" size="sm" className="h-10 gap-1.5 text-destructive" onClick={() => handleDeleteCustom(activeTemplate.id)}>
                  <Trash2 className="h-4 w-4" aria-hidden /> Eliminar
                </Button>
              </>
            ) : null}

            <Button type="button" size="sm" className="h-10 gap-1.5 ml-auto" onClick={() => void handleExportExcel()}>
              <Download className="h-4 w-4" aria-hidden /> Exportar Excel
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Editor de plantillas propias */}
      {editing ? (
        <Card className="border-primary/40">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Editar plantilla personalizada</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="tpl-name">Nombre</Label>
                <Input id="tpl-name" value={editing.nombre} onChange={e => setEditing({ ...editing, nombre: e.target.value })} className="h-10" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="tpl-glosa">Glosa</Label>
                <Input id="tpl-glosa" value={editing.glosa} onChange={e => setEditing({ ...editing, glosa: e.target.value })} className="h-10" />
              </div>
            </div>
            <div className="space-y-2">
              {editing.lineas.map((line, i) => (
                <div key={i} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-md border p-2">
                  <Input
                    aria-label="Cuenta PCGE"
                    placeholder="Cuenta"
                    value={line.cuenta}
                    onChange={e => {
                      const next = [...editing.lineas];
                      next[i] = { ...next[i], cuenta: e.target.value };
                      setEditing({ ...editing, lineas: next });
                    }}
                    className="sm:col-span-2 h-9 font-mono"
                  />
                  <Input
                    aria-label="Descripción de cuenta"
                    placeholder="Descripción"
                    value={line.descripcion}
                    onChange={e => {
                      const next = [...editing.lineas];
                      next[i] = { ...next[i], descripcion: e.target.value };
                      setEditing({ ...editing, lineas: next });
                    }}
                    className="sm:col-span-4 h-9"
                  />
                  <Select
                    value={line.lado}
                    onValueChange={v => {
                      const next = [...editing.lineas];
                      next[i] = { ...next[i], lado: v as 'DEBE' | 'HABER' };
                      setEditing({ ...editing, lineas: next });
                    }}
                  >
                    <SelectTrigger className="sm:col-span-2 h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DEBE">DEBE</SelectItem>
                      <SelectItem value="HABER">HABER</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input
                    aria-label="Fórmula (TOTAL, BASE, IGV)"
                    placeholder="BASE"
                    value={line.formula}
                    onChange={e => {
                      const next = [...editing.lineas];
                      next[i] = { ...next[i], formula: e.target.value };
                      setEditing({ ...editing, lineas: next });
                    }}
                    className="sm:col-span-3 h-9 font-mono"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Quitar línea"
                    className="sm:col-span-1 h-9 w-9 text-destructive"
                    onClick={() => setEditing({ ...editing, lineas: editing.lineas.filter((_, idx) => idx !== i) })}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setEditing({
                    ...editing,
                    lineas: [...editing.lineas, { cuenta: '', descripcion: '', lado: 'DEBE', formula: 'TOTAL' }],
                  })
                }
              >
                <Plus className="h-3.5 w-3.5 mr-1" aria-hidden /> Añadir línea
              </Button>
            </div>
            <div className="flex gap-2 pt-2">
              <Button type="button" onClick={handleSaveCustom} className="h-10">Guardar plantilla</Button>
              <Button type="button" variant="outline" onClick={() => setEditing(null)} className="h-10 gap-1">
                <RotateCcw className="h-4 w-4" aria-hidden /> Cancelar
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Tabla del asiento */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3">
          <div>
            <CardTitle className="text-base">{activeTemplate.nombre}</CardTitle>
            <CardDescription className="text-xs">Glosa: {activeTemplate.glosa}</CardDescription>
          </div>
          <Badge variant={computed.balanced ? 'secondary' : 'destructive'} className="gap-1.5 self-start sm:self-center">
            {computed.balanced ? <CheckCircle2 className="h-3.5 w-3.5 text-accent-accessible" aria-hidden /> : <AlertTriangle className="h-3.5 w-3.5" aria-hidden />}
            {computed.balanced ? 'Partida doble cuadrada' : 'Asiento descuadrado'}
          </Badge>
        </CardHeader>
        <CardContent className="p-0 sm:p-6 sm:pt-0">
          <div className="table-scroll-container">
            <table className="w-full text-sm border-collapse min-w-[500px]">
              <thead>
                <tr className="bg-secondary text-left border-b">
                  <th className="p-2.5 font-bold">Cuenta</th>
                  <th className="p-2.5 font-bold">Descripción</th>
                  <th className="p-2.5 font-bold text-right">Debe</th>
                  <th className="p-2.5 font-bold text-right">Haber</th>
                </tr>
              </thead>
              <tbody>
                {computed.lines.map((l, idx) => (
                  <tr key={idx} className="border-b">
                    <td className="p-2.5 font-mono font-semibold">{l.cuenta}</td>
                    <td className="p-2.5">
                      {l.descripcion}
                      {l.error ? <span className="ml-2 text-xs text-destructive">(Fórmula inválida)</span> : null}
                    </td>
                    <td className="p-2.5 text-right tabular-nums">{l.lado === 'DEBE' ? formatPEN(l.monto) : ''}</td>
                    <td className="p-2.5 text-right tabular-nums">{l.lado === 'HABER' ? formatPEN(l.monto) : ''}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-muted/50 font-bold border-t">
                  <td className="p-2.5" colSpan={2}>TOTALES</td>
                  <td className="p-2.5 text-right tabular-nums">{formatPEN(computed.debe)}</td>
                  <td className="p-2.5 text-right tabular-nums">{formatPEN(computed.haber)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
