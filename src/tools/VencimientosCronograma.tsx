"use client";

import React, { useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, Download, Plus, Trash2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { CRONOGRAMAS_SUNAT } from '@/lib/peruTaxData';

const MONTH_ABBR = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Set', 'Oct', 'Nov', 'Dic'];
const MONTH_NAMES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const RUC_GROUPS = [
  { key: 'ruc_0', label: '0' },
  { key: 'ruc_1', label: '1' },
  { key: 'ruc_2_3', label: '2 y 3' },
  { key: 'ruc_4_5', label: '4 y 5' },
  { key: 'ruc_6_7', label: '6 y 7' },
  { key: 'ruc_8_9', label: '8 y 9' },
  { key: 'buenos_contribuyentes', label: 'B.C.' },
] as const;

function downloadIcsEvent(title: string, dateIso: string, description: string) {
  const dt = dateIso.replace(/-/g, '');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BILUZ//Cronograma SUNAT//ES',
    'BEGIN:VEVENT',
    `UID:biluz-${dt}-${Math.random().toString(36).slice(2)}@tools.ebiluz.com`,
    `DTSTART;VALUE=DATE:${dt}`,
    `DTEND;VALUE=DATE:${dt}`,
    `SUMMARY:${title}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `SUNAT_Vencimiento_${dateIso}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function daysDiffFromToday(iso: string): number {
  const today = new Date();
  const t = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const [y, m, d] = iso.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - t) / 86400000);
}

export function VencimientosCronograma() {
  const years = Object.keys(CRONOGRAMAS_SUNAT).sort((a, b) => b.localeCompare(a));
  const [selectedYear, setSelectedYear] = useLocalStorage('vencimientos-year', years.includes(String(new Date().getFullYear())) ? String(new Date().getFullYear()) : '2026');
  const [selectedPeriod, setSelectedPeriod] = useLocalStorage('vencimientos-period', MONTH_ABBR[(new Date().getMonth() + 11) % 12]);
  const [ruc, setRuc] = useLocalStorage('vencimientos-ruc', '');
  const [profiles, setProfiles] = useLocalStorage<string[]>('vencimientos-profiles-v1', ['Principal']);
  const [activeProfile, setActiveProfile] = useLocalStorage('vencimientos-active-profile-v1', 'Principal');
  const [declaredMap, setDeclaredMap] = useLocalStorage<Record<string, boolean>>('vencimientos-declarado-v1', {});
  const [newProfile, setNewProfile] = useState('');

  const lastDigit = ruc.length === 11 ? Number.parseInt(ruc.charAt(10), 10) : null;
  const rows = CRONOGRAMAS_SUNAT[selectedYear] ?? CRONOGRAMAS_SUNAT['2026'];
  const periodData = rows.find(r => r.periodo === selectedPeriod);
  const periodName = MONTH_NAMES[MONTH_ABBR.indexOf(selectedPeriod)] ?? selectedPeriod;

  const isRucInGroup = (groupKey: string) => {
    if (lastDigit === null) return false;
    if (groupKey === 'ruc_0') return lastDigit === 0;
    if (groupKey === 'ruc_1') return lastDigit === 1;
    if (groupKey === 'ruc_2_3') return lastDigit === 2 || lastDigit === 3;
    if (groupKey === 'ruc_4_5') return lastDigit === 4 || lastDigit === 5;
    if (groupKey === 'ruc_6_7') return lastDigit === 6 || lastDigit === 7;
    if (groupKey === 'ruc_8_9') return lastDigit === 8 || lastDigit === 9;
    return false;
  };

  const makeKey = (groupKey: string) => `${activeProfile}|${selectedYear}|${selectedPeriod}|${groupKey}`;

  const toggleDeclared = (groupKey: string) => {
    const k = makeKey(groupKey);
    setDeclaredMap(prev => ({ ...prev, [k]: !prev[k] }));
  };

  const handleAddProfile = () => {
    const clean = newProfile.trim();
    if (!clean || profiles.includes(clean)) return;
    setProfiles([...profiles, clean]);
    setActiveProfile(clean);
    setNewProfile('');
  };

  const handleDeleteProfile = (prof: string) => {
    if (profiles.length <= 1) return;
    const next = profiles.filter(p => p !== prof);
    setProfiles(next);
    if (activeProfile === prof) setActiveProfile(next[0]);
  };

  const summaryDeclared = useMemo(
    () => RUC_GROUPS.filter(g => declaredMap[makeKey(g.key)]).length,
    [declaredMap, activeProfile, selectedYear, selectedPeriod]
  );

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <CalendarClock className="h-5 w-5 text-primary" aria-hidden />
            Consulta por año, periodo y RUC ({selectedYear})
          </CardTitle>
          <CardDescription>
            Referencia estructural R.S. N.º 281-2022/SUNAT. Registra localmente tus periodos declarados por perfil o descarga el recordatorio en tu calendario (.ics).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="crono-year">Año</Label>
              <Select value={selectedYear} onValueChange={setSelectedYear}>
                <SelectTrigger id="crono-year" className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {years.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="crono-period">Periodo tributario</Label>
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger id="crono-period" className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MONTH_NAMES.map((m, i) => <SelectItem key={m} value={MONTH_ABBR[i]}>{m}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="crono-ruc">RUC para resaltar grupo</Label>
              <Input
                id="crono-ruc"
                inputMode="numeric"
                maxLength={11}
                placeholder="11 dígitos (opcional)"
                value={ruc}
                onChange={e => setRuc(e.target.value.replace(/\D/g, ''))}
                className="h-11 tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="crono-profile">Perfil local (control Declarado)</Label>
              <Select value={activeProfile} onValueChange={setActiveProfile}>
                <SelectTrigger id="crono-profile" className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {profiles.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Gestión rápida de perfiles */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Input
              aria-label="Nuevo perfil local"
              placeholder="Nuevo perfil (ej. Empresa A)"
              value={newProfile}
              onChange={e => setNewProfile(e.target.value)}
              className="h-9 w-48"
            />
            <Button type="button" variant="outline" size="sm" className="h-9 gap-1" onClick={handleAddProfile}>
              <Plus className="h-3.5 w-3.5" aria-hidden /> Añadir perfil
            </Button>
            {profiles.length > 1 ? (
              <Button type="button" variant="ghost" size="sm" className="h-9 text-destructive gap-1" onClick={() => handleDeleteProfile(activeProfile)}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden /> Quitar &ldquo;{activeProfile}&rdquo;
              </Button>
            ) : null}
            <span className="text-muted-foreground ml-auto tabular-nums">
              Declarados en {periodName} {selectedYear}: <strong>{summaryDeclared}/{RUC_GROUPS.length}</strong>
            </span>
          </div>
        </CardContent>
      </Card>

      {periodData ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {RUC_GROUPS.map(g => {
            const dateIso = periodData[g.key];
            const diff = daysDiffFromToday(dateIso);
            const highlighted = isRucInGroup(g.key);
            const isDeclared = Boolean(declaredMap[makeKey(g.key)]);
            const formatted = new Intl.DateTimeFormat('es-PE', {
              weekday: 'short',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
              timeZone: 'UTC',
            }).format(new Date(`${dateIso}T00:00:00Z`));

            return (
              <div
                key={g.key}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3 bg-card ${
                  highlighted ? 'ring-2 ring-primary border-primary' : ''
                } ${isDeclared ? 'border-biluz-teal/60 bg-biluz-teal/5' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground">Dígito: {g.label}</span>
                  {highlighted ? <Badge className="text-[10px]">Tu RUC</Badge> : null}
                </div>

                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground">Vence el</p>
                  <p className="text-base font-bold text-primary capitalize leading-snug">{formatted}</p>
                  <p className="text-xs font-semibold tabular-nums">
                    {isDeclared ? (
                      <span className="text-accent-accessible inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden /> Declarado ({activeProfile})
                      </span>
                    ) : diff < 0 ? (
                      <span className="text-destructive">Vencido hace {Math.abs(diff)} d.</span>
                    ) : diff === 0 ? (
                      <span className="text-destructive">¡Vence hoy!</span>
                    ) : (
                      <span className="text-muted-foreground">Faltan {diff} día(s)</span>
                    )}
                  </p>
                </div>

                <div className="flex gap-1.5 pt-1">
                  <Button
                    type="button"
                    variant={isDeclared ? 'default' : 'outline'}
                    size="sm"
                    className="flex-1 h-9 text-xs"
                    onClick={() => toggleDeclared(g.key)}
                  >
                    {isDeclared ? 'Declarado' : 'Marcar declarado'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 shrink-0"
                    aria-label={`Exportar evento .ics para dígito ${g.label}`}
                    onClick={() =>
                      downloadIcsEvent(
                        `Vencimiento SUNAT ${periodName} ${selectedYear} (Dígito ${g.label})`,
                        dateIso,
                        `Declaración mensual SUNAT — Perfil ${activeProfile}.`
                      )
                    }
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
