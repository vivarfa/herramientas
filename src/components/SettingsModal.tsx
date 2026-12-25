"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Settings,
  KeyRound,
  Trash2,
  Shield,
  ExternalLink,
  BookOpen,
} from 'lucide-react';
import { ThemeToggle } from './ThemeToggle';
import { CATALOGO_HERRAMIENTAS } from '@/lib/catalogo';
import { ToolIcon } from './ToolIcon';
import { TC_WIDGET_PREF_KEY } from './GlobalTcWidget';
import {
  getSavedProKey,
  setSavedProKey,
  maskApiKey,
  fetchQuotaStatus,
  RUC_CACHE_STORAGE,
} from '@/lib/biluzApi';

export function SettingsModal() {
  const [open, setOpen] = useState(false);
  const [tcEnabled, setTcEnabled] = useState(true);
  const [proKeyInput, setProKeyInput] = useState('');
  const [savedMasked, setSavedMasked] = useState('');
  const [apiStatus, setApiStatus] = useState<string | null>(null);
  const [testingKey, setTestingKey] = useState(false);
  const [clearNotice, setClearNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    try {
      setTcEnabled(window.localStorage.getItem(TC_WIDGET_PREF_KEY) !== 'false');
      setSavedMasked(maskApiKey(getSavedProKey()));
    } catch {
      setTcEnabled(true);
    }
  }, [open]);

  const toggleTcWidget = (checked: boolean) => {
    setTcEnabled(checked);
    try {
      window.localStorage.setItem(TC_WIDGET_PREF_KEY, checked ? 'true' : 'false');
      window.dispatchEvent(new Event('biluz-tc-pref-changed'));
    } catch {
      // ignorar
    }
  };

  const handleSaveProKey = async () => {
    const clean = proKeyInput.trim();
    if (!clean) return;
    setTestingKey(true);
    setApiStatus(null);
    const res = await fetchQuotaStatus({ overrideKey: clean });
    setTestingKey(false);
    if (!res.ok) {
      setApiStatus(`No se guardó: ${res.error}`);
      return;
    }
    setSavedProKey(clean);
    setSavedMasked(maskApiKey(clean));
    setProKeyInput('');
    setApiStatus(
      res.quota.isUnlimited
        ? `Clave verificada (${res.quota.cliente || 'PRO'} · Plan ${res.quota.plan || 'unlimited'}). Consultas: ILIMITADAS.`
        : `Clave verificada (${res.quota.cliente || 'PRO'} · Plan ${res.quota.plan || 'PRO'}). Disponibles RUC: ${res.quota.rucRestantes ?? '—'}, CPE: ${res.quota.cpeRestantes ?? '—'}.`
    );
  };

  const handleRemoveProKey = () => {
    setSavedProKey('');
    setSavedMasked('');
    setApiStatus('Clave PRO eliminada. Se volverá a usar la cuota gratuita por IP.');
  };

  const handleClearSensitiveCaches = () => {
    try {
      window.localStorage.removeItem(RUC_CACHE_STORAGE);
      window.localStorage.removeItem('biluz_sire_optin_v2');
      window.localStorage.removeItem('sire-compras-data');
      window.localStorage.removeItem('sire-ventas-data');
      setClearNotice('Se eliminaron cachés opcionales de RUC y SIRE almacenados en este navegador.');
    } catch {
      setClearNotice('No se pudo acceder al almacenamiento local.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-10 w-10"
          aria-label="Abrir configuración y guía de herramientas"
        >
          <Settings className="h-5 w-5" aria-hidden />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[760px] max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-foreground">
            <Settings className="h-5 w-5 text-primary" aria-hidden />
            Configuración y Guía BILUZ
          </DialogTitle>
          <DialogDescription>
            Ajustes locales, guía de las {CATALOGO_HERRAMIENTAS.length} herramientas y clave API opcional.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="settings" className="w-full">
          <TabsList className="grid w-full grid-cols-3 h-auto">
            <TabsTrigger value="settings" className="min-h-[40px]">Ajustes</TabsTrigger>
            <TabsTrigger value="tools" className="min-h-[40px]">Guía ({CATALOGO_HERRAMIENTAS.length})</TabsTrigger>
            <TabsTrigger value="privacy" className="min-h-[40px]">Privacidad</TabsTrigger>
          </TabsList>

          <ScrollArea className="h-[460px] w-full pr-2">
            <TabsContent value="settings" className="space-y-5 mt-4">
              <div className="flex items-center justify-between gap-4 rounded-lg border p-3.5">
                <div>
                  <p className="text-sm font-semibold text-foreground">Apariencia</p>
                  <p className="text-xs text-muted-foreground">Alterna entre tema claro, oscuro o del sistema.</p>
                </div>
                <ThemeToggle />
              </div>

              <div className="flex items-center justify-between gap-4 rounded-lg border p-3.5">
                <div className="space-y-0.5">
                  <Label htmlFor="tc-widget-toggle" className="text-sm font-semibold text-foreground">
                    Mostrar botón global T.C. en la barra superior
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Acceso rápido a la última cotización publicada por SUNAT.
                  </p>
                </div>
                <Switch id="tc-widget-toggle" checked={tcEnabled} onCheckedChange={toggleTcWidget} />
              </div>

              <Separator />

              <div className="rounded-lg border p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4 w-4 text-accent-accessible" aria-hidden />
                  <h3 className="text-sm font-bold text-foreground">Clave API PRO (opcional)</h3>
                </div>
                <p className="text-xs text-muted-foreground">
                  Todas las calculadoras locales y exportaciones son gratuitas sin registro. Si cuentas con una clave API PRO para ampliar consultas RUC/SSCO o CPE, puedes configurarla aquí. Se guarda únicamente en este navegador.
                </p>
                {savedMasked ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-muted/50 px-3 py-2 text-xs">
                    <span>
                      Clave configurada: <code className="font-mono font-semibold">{savedMasked}</code>
                    </span>
                    <Button variant="outline" size="sm" className="h-9 text-destructive gap-1" onClick={handleRemoveProKey}>
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                      Quitar
                    </Button>
                  </div>
                ) : null}
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="flex-1">
                    <Label htmlFor="settings-pro-key" className="sr-only">Clave API PRO</Label>
                    <Input
                      id="settings-pro-key"
                      type="password"
                      autoComplete="off"
                      placeholder="Ingresa tu clave API PRO..."
                      value={proKeyInput}
                      onChange={e => setProKeyInput(e.target.value)}
                      className="h-10"
                    />
                  </div>
                  <Button
                    type="button"
                    className="h-10"
                    onClick={() => void handleSaveProKey()}
                    disabled={!proKeyInput.trim() || testingKey}
                  >
                    {testingKey ? 'Verificando...' : 'Guardar clave'}
                  </Button>
                </div>
                {apiStatus ? (
                  <p role="status" className="text-xs text-foreground font-medium">
                    {apiStatus}
                  </p>
                ) : null}
              </div>

              <div className="rounded-lg border bg-muted/30 p-3.5 text-xs text-muted-foreground space-y-1">
                <p>
                  <strong>BILUZ Web Tools</strong> — Suite contable independiente (no es portal oficial de SUNAT).
                </p>
                <p>
                  Sitio del estudio:{' '}
                  <a
                    href="https://ebiluz.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline hover:no-underline"
                  >
                    ebiluz.com
                  </a>
                  {' · '}
                  Soporte:{' '}
                  <a
                    href="mailto:avivarfa@gmail.com?subject=Soporte%20BILUZ%20Web%20Tools"
                    className="text-primary underline hover:no-underline"
                  >
                    avivarfa@gmail.com
                  </a>
                </p>
              </div>
            </TabsContent>

            <TabsContent value="tools" className="space-y-3 mt-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <BookOpen className="h-4 w-4 text-primary" aria-hidden />
                Catálogo completo sincronizado
              </div>
              <div className="grid gap-2.5">
                {CATALOGO_HERRAMIENTAS.map(tool => (
                  <Link
                    key={tool.id}
                    href={`/${tool.slug}`}
                    onClick={() => setOpen(false)}
                    className="flex items-start gap-3 rounded-lg border p-3 hover:bg-muted/50 transition-colors"
                  >
                    <div className="rounded-md bg-primary/10 p-2 text-primary shrink-0">
                      <ToolIcon name={tool.iconName} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-foreground">{tool.name}</span>
                        <Badge variant="secondary" className="text-[11px]">{tool.category}</Badge>
                        {tool.hasExternalApi ? (
                          <Badge variant="outline" className="text-[11px] border-biluz-teal/50 text-accent-accessible">
                            Cuota mensual
                          </Badge>
                        ) : null}
                      </div>
                      <p className="text-xs text-muted-foreground">{tool.shortDescription}</p>
                    </div>
                    <ExternalLink className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-1" aria-hidden />
                  </Link>
                ))}
              </div>
            </TabsContent>

            <TabsContent value="privacy" className="space-y-4 mt-4">
              <div className="rounded-lg border p-4 space-y-2 text-sm">
                <div className="flex items-center gap-2 font-bold text-foreground">
                  <Shield className="h-4 w-4 text-accent-accessible" aria-hidden />
                  Tratamiento local de documentos y datos
                </div>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-muted-foreground">
                  <li>Los archivos SIRE, XML UBL y PDF se leen localmente en tu navegador; no se suben a servidores de BILUZ.</li>
                  <li>Los datos sensibles (resultados SIRE o consultas masivas RUC) permanecen en memoria por defecto salvo que actives persistencia local opcional.</li>
                  <li>Nunca incluimos importes, RUCs de clientes ni documentos en URLs, telemetría ni registros.</li>
                  <li>Las consultas externas (RUC/SSCO y CPE) informan antes qué campos se envían y el saldo disponible por IP.</li>
                </ul>
              </div>
              <div className="rounded-lg border p-4 space-y-2">
                <p className="text-sm font-semibold text-foreground">Limpiar cachés opcionales</p>
                <p className="text-xs text-muted-foreground">
                  Elimina datos guardados voluntariamente de RUC y SIRE en este navegador (no borra tus plantillas ni accesos rápidos).
                </p>
                <Button variant="outline" size="sm" className="h-10 gap-1.5 text-destructive" onClick={handleClearSensitiveCaches}>
                  <Trash2 className="h-4 w-4" aria-hidden />
                  Borrar cachés RUC y SIRE
                </Button>
                {clearNotice ? (
                  <p role="status" className="text-xs text-accent-accessible font-medium">{clearNotice}</p>
                ) : null}
              </div>
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
