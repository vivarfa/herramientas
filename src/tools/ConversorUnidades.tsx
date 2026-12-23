"use client";

import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Ruler } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UNIT_CATEGORIES, convertUnit, type UnitCategory } from '@/lib/calculators';
import { formatFlexiblePE, parseLocalizedNumber } from '@/lib/format';

export function ConversorUnidades() {
  const [category, setCategory] = useState<UnitCategory>('volumen');
  const [amountStr, setAmountStr] = useState('1');
  const [fromUnit, setFromUnit] = useState('gal_us');
  const [toUnit, setToUnit] = useState('L');

  const handleCategoryChange = (nextCat: UnitCategory) => {
    setCategory(nextCat);
    const units = UNIT_CATEGORIES[nextCat].units;
    setFromUnit(units[0].key);
    setToUnit(units[1]?.key ?? units[0].key);
  };

  const handleSwap = () => {
    setFromUnit(toUnit);
    setToUnit(fromUnit);
  };

  const amount = parseLocalizedNumber(amountStr);
  const result = useMemo(() => convertUnit(amount, fromUnit, toUnit), [amount, fromUnit, toUnit]);
  const units = UNIT_CATEGORIES[category].units;
  const toDef = units.find(u => u.key === toUnit);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <Ruler className="h-5 w-5 text-primary" aria-hidden />
          Conversión exacta por magnitud
        </CardTitle>
        <CardDescription>
          Selecciona peso, longitud o volumen. Distingue explícitamente galón US (3.78541 L) y galón Imperial UK (4.54609 L).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Elegir magnitud">
          {(Object.keys(UNIT_CATEGORIES) as UnitCategory[]).map(cat => (
            <Button
              key={cat}
              type="button"
              variant={category === cat ? 'default' : 'outline'}
              className="min-h-[42px]"
              aria-pressed={category === cat}
              onClick={() => handleCategoryChange(cat)}
            >
              {UNIT_CATEGORIES[cat].name}
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto_1fr] gap-3 items-end">
          <div className="space-y-1.5">
            <Label htmlFor="unit-amount">Cantidad</Label>
            <Input
              id="unit-amount"
              inputMode="decimal"
              value={amountStr}
              onChange={e => setAmountStr(e.target.value)}
              placeholder="Ej. 10"
              className="h-11 tabular-nums text-base"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="unit-from">De</Label>
            <Select value={fromUnit} onValueChange={setFromUnit}>
              <SelectTrigger id="unit-from" className="h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {units.map(u => (
                  <SelectItem key={u.key} value={u.key}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={handleSwap}
            aria-label="Intercambiar unidad de origen y destino"
            className="h-11 w-full md:w-11"
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden />
          </Button>

          <div className="space-y-1.5">
            <Label htmlFor="unit-to">A</Label>
            <Select value={toUnit} onValueChange={setToUnit}>
              <SelectTrigger id="unit-to" className="h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {units.map(u => (
                  <SelectItem key={u.key} value={u.key}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div
          aria-live="polite"
          className="rounded-xl border border-primary/25 bg-primary/5 p-5 text-center space-y-1"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Resultado</p>
          <p className="text-3xl font-bold tabular-nums text-primary break-words">
            {result.ok ? `${formatFlexiblePE(result.value, 6)} ${toDef?.short ?? toUnit}` : '—'}
          </p>
          {!result.ok && amountStr.trim() ? (
            <p className="text-xs text-destructive">{result.error}</p>
          ) : null}
        </div>

        {Number.isFinite(amount) ? (
          <div className="space-y-2">
            <p className="text-sm font-bold text-foreground">Equivalencias rápidas para {formatFlexiblePE(amount, 4)}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {units.map(u => {
                const r = convertUnit(amount, fromUnit, u.key);
                return (
                  <div key={u.key} className="rounded-lg border bg-card p-3 flex items-center justify-between gap-2 text-sm">
                    <span className="text-muted-foreground">{u.short}</span>
                    <span className="font-semibold tabular-nums text-foreground">
                      {r.ok ? formatFlexiblePE(r.value, 6) : '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
