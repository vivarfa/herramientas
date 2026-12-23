"use client";

import React, { useMemo, useState } from 'react';
import { Copy, Check, SpellCheck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { copyToClipboard } from '@/lib/utils';
import { numberToWordsPE, type CurrencyCode } from '@/lib/calculators';
import { parseLocalizedNumber } from '@/lib/format';

export function NumeroALetrasConverter() {
  const { toast } = useToast();
  const [amountStr, setAmountStr] = useState('1180.50');
  const [currency, setCurrency] = useState<CurrencyCode>('PEN');
  const [includeSon, setIncludeSon] = useState(true);
  const [copied, setCopied] = useState(false);

  const parsed = parseLocalizedNumber(amountStr);
  const output = useMemo(() => {
    if (amountStr.trim() === '') return '';
    if (!Number.isFinite(parsed)) return 'Ingresa un número válido.';
    return numberToWordsPE(parsed, currency, includeSon);
  }, [amountStr, parsed, currency, includeSon]);

  const handleCopy = () => {
    if (!output) return;
    void copyToClipboard(output, () => {
      setCopied(true);
      toast({ title: 'Texto copiado', description: 'Importe en letras copiado al portapapeles.' });
      setTimeout(() => setCopied(false), 1500);
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <SpellCheck className="h-5 w-5 text-primary" aria-hidden />
          Convertir monto numérico a letras
        </CardTitle>
        <CardDescription>
          Admite cero, céntimos redondeados a 2 decimales y monedas PEN, USD y EUR.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="num-letras-input">Importe numérico</Label>
            <Input
              id="num-letras-input"
              inputMode="decimal"
              value={amountStr}
              onChange={e => setAmountStr(e.target.value)}
              placeholder="Ej. 0.00 o 1180.50"
              className="h-12 text-lg font-semibold tabular-nums"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="num-letras-curr">Moneda</Label>
            <Select value={currency} onValueChange={v => setCurrency(v as CurrencyCode)}>
              <SelectTrigger id="num-letras-curr" className="h-12"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="PEN">Soles (PEN)</SelectItem>
                <SelectItem value="USD">Dólares Americanos (USD)</SelectItem>
                <SelectItem value="EUR">Euros (EUR)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Switch id="num-letras-son" checked={includeSon} onCheckedChange={setIncludeSon} />
          <Label htmlFor="num-letras-son" className="text-sm cursor-pointer">
            Incluir prefijo legal &ldquo;SON:&rdquo;
          </Label>
        </div>

        <div aria-live="polite" className="rounded-xl border border-primary/30 bg-primary/5 p-5 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Resultado en letras</p>
          <p className="text-lg sm:text-xl font-bold text-foreground break-words leading-snug">
            {output || '—'}
          </p>
          <Button type="button" onClick={handleCopy} disabled={!output} className="h-10 gap-2">
            {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied ? 'Copiado' : 'Copiar texto'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
