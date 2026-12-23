"use client";

import React, { useState } from 'react';
import { ExternalLink, Plus, Pencil, Trash2, RotateCcw, AlertTriangle, Link as LinkIcon } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useLocalStorage } from '@/hooks/use-local-storage';
import { STABLE_PUBLIC_QUICK_LINKS } from '@/lib/peruTaxData';
import { validateSafeHttpsUrl } from '@/lib/security';

interface QuickLinkItem {
  id: string;
  title: string;
  url: string;
  category: string;
  description: string;
}

export function AccesosRapidos() {
  const [links, setLinks] = useLocalStorage<QuickLinkItem[]>('biluz-quick-links-v2', STABLE_PUBLIC_QUICK_LINKS);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [category, setCategory] = useState('Personal');
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setUrl('https://');
    setCategory('Personal');
    setDescription('');
    setErrorMsg(null);
    setShowForm(true);
  };

  const openEdit = (item: QuickLinkItem) => {
    setEditingId(item.id);
    setTitle(item.title);
    setUrl(item.url);
    setCategory(item.category);
    setDescription(item.description);
    setErrorMsg(null);
    setShowForm(true);
  };

  const handleSave = () => {
    if (!title.trim()) {
      setErrorMsg('Ingresa un título para el acceso rápido.');
      return;
    }
    const check = validateSafeHttpsUrl(url);
    if (!check.ok) {
      setErrorMsg(check.error);
      return;
    }
    setErrorMsg(null);
    const entry: QuickLinkItem = {
      id: editingId ?? `lnk-${Date.now()}`,
      title: title.trim(),
      url: check.url,
      category: category.trim() || 'Personal',
      description: description.trim(),
    };
    setLinks(prev => (editingId ? prev.map(x => (x.id === editingId ? entry : x)) : [...prev, entry]));
    setShowForm(false);
    setEditingId(null);
  };

  const handleDelete = (id: string) => {
    setLinks(prev => prev.filter(x => x.id !== id));
  };

  const handleRestoreDefaults = () => {
    setLinks(STABLE_PUBLIC_QUICK_LINKS);
    setShowForm(false);
    setErrorMsg(null);
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2 text-lg">
              <LinkIcon className="h-5 w-5 text-primary" aria-hidden />
              Enlaces HTTPS públicos estables
            </CardTitle>
            <CardDescription>
              Crea, edita, elimina o restaura accesos. Se bloquean parámetros de sesión/OAuth (state, token, code).
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" className="h-10 gap-1.5" onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden /> Nuevo acceso
            </Button>
            <Button type="button" variant="outline" size="sm" className="h-10 gap-1.5" onClick={handleRestoreDefaults}>
              <RotateCcw className="h-4 w-4" aria-hidden /> Restaurar predeterminados
            </Button>
          </div>
        </CardHeader>

        {showForm ? (
          <CardContent className="border-t pt-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="ql-title">Título</Label>
                <Input id="ql-title" value={title} onChange={e => setTitle(e.target.value)} placeholder="Ej. Portal SUNAT" className="h-10" />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ql-cat">Categoría</Label>
                <Input id="ql-cat" value={category} onChange={e => setCategory(e.target.value)} placeholder="SUNAT" className="h-10" />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="ql-url">URL pública HTTPS estable</Label>
              <Input id="ql-url" type="url" value={url} onChange={e => setUrl(e.target.value)} placeholder="https://www.sunat.gob.pe/" className="h-10" />
            </div>
            <div className="space-y-1">
              <Label htmlFor="ql-desc">Descripción breve (opcional)</Label>
              <Input id="ql-desc" value={description} onChange={e => setDescription(e.target.value)} className="h-10" />
            </div>
            {errorMsg ? (
              <div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-2.5 text-xs flex gap-2">
                <AlertTriangle className="h-4 w-4 text-destructive shrink-0" aria-hidden />
                <span>{errorMsg}</span>
              </div>
            ) : null}
            <div className="flex gap-2">
              <Button type="button" className="h-10" onClick={handleSave}>
                {editingId ? 'Guardar cambios' : 'Añadir acceso'}
              </Button>
              <Button type="button" variant="outline" className="h-10" onClick={() => setShowForm(false)}>
                Cancelar
              </Button>
            </div>
          </CardContent>
        ) : null}
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {links.map(item => (
          <article key={item.id} className="rounded-xl border bg-card p-4 flex flex-col justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <Badge variant="secondary" className="text-[11px]">{item.category}</Badge>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    aria-label={`Editar ${item.title}`}
                    onClick={() => openEdit(item)}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive"
                    aria-label={`Eliminar ${item.title}`}
                    onClick={() => handleDelete(item.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </Button>
                </div>
              </div>
              <h3 className="text-sm font-bold text-foreground">{item.title}</h3>
              {item.description ? <p className="text-xs text-muted-foreground">{item.description}</p> : null}
            </div>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-bold text-primary hover:underline break-all"
            >
              Abrir portal <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}
