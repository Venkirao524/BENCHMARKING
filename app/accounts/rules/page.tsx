'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { STATUS_LABELS } from '@/lib/rules/status-labels';
import { SOURCE_LIST } from '@/lib/rules/source-lists';
import { ACCOUNT_FIELD_RULES, SPECIAL_SCENARIOS, MANDATORY_SOURCE_AUDIT } from '@/lib/rules/account-rules';

export default function AccountRulesPage() {
  const [search, setSearch] = useState('');

  const filteredRules = search
    ? ACCOUNT_FIELD_RULES.filter(
        r =>
          r.field.toLowerCase().includes(search.toLowerCase()) ||
          r.description.toLowerCase().includes(search.toLowerCase())
      )
    : ACCOUNT_FIELD_RULES;

  const filteredSources = search
    ? SOURCE_LIST.filter(
        s =>
          s.name.toLowerCase().includes(search.toLowerCase()) ||
          s.notes.toLowerCase().includes(search.toLowerCase())
      )
    : SOURCE_LIST;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Account Benchmarking Rules</h1>
          <p className="text-slate-500 text-sm mt-1">
            Complete validation rules from the account-benchmarking skill
          </p>
        </div>
        <Link href="/accounts">
          <Button variant="outline" size="sm">Back to Accounts</Button>
        </Link>
      </div>

      <Input
        placeholder="Search rules..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm"
      />

      {/* Status Labels */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Validation Status Labels</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {STATUS_LABELS.map((label) => (
              <div
                key={label.value}
                className="p-3 rounded-lg border"
                style={{ backgroundColor: label.bgColor }}
              >
                <p className="font-semibold text-sm" style={{ color: label.color }}>
                  {label.value}
                </p>
                <p className="text-xs text-slate-600 mt-1">{label.meaning}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Field Rules */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Field Validation Rules</CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion className="space-y-2">
            {filteredRules.map((rule) => (
              <AccordionItem key={rule.field} value={rule.field} className="border rounded-lg px-4">
                <AccordionTrigger className="text-sm font-medium">
                  <div className="flex items-center gap-2">
                    {rule.field}
                    {rule.tolerance && (
                      <Badge variant="outline" className="text-xs">{rule.tolerance}</Badge>
                    )}
                  </div>
                </AccordionTrigger>
                <AccordionContent className="space-y-3 text-sm">
                  <p className="text-slate-600">{rule.description}</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-2 rounded bg-green-50">
                      <p className="font-medium text-green-800 text-xs">Correct</p>
                      <p className="text-xs text-green-700 mt-1">{rule.correctCriteria}</p>
                    </div>
                    <div className="p-2 rounded bg-red-50">
                      <p className="font-medium text-red-800 text-xs">Incorrect</p>
                      <p className="text-xs text-red-700 mt-1">{rule.incorrectCriteria}</p>
                    </div>
                    <div className="p-2 rounded bg-gray-50">
                      <p className="font-medium text-gray-800 text-xs">Null</p>
                      <p className="text-xs text-gray-600 mt-1">{rule.nullCriteria}</p>
                    </div>
                    <div className="p-2 rounded bg-yellow-50">
                      <p className="font-medium text-yellow-800 text-xs">Not Found</p>
                      <p className="text-xs text-yellow-700 mt-1">{rule.notFoundCriteria}</p>
                    </div>
                  </div>
                  {rule.specialNotes.length > 0 && (
                    <div className="mt-2">
                      <p className="font-medium text-xs text-slate-700">Special Notes:</p>
                      <ul className="list-disc list-inside text-xs text-slate-600 space-y-1 mt-1">
                        {rule.specialNotes.map((note, i) => (
                          <li key={i}>{note}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>

      {/* Source Guidelines */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Source Guidelines</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {(['approved', 'prohibited', 'neutral'] as const).map((category) => {
            const sources = filteredSources.filter(s => s.category === category);
            const config = {
              approved: { label: 'Approved', color: 'bg-green-100 text-green-800', icon: '\u2705' },
              prohibited: { label: 'Prohibited', color: 'bg-red-100 text-red-800', icon: '\u274C' },
              neutral: { label: 'Neutral / Use With Caution', color: 'bg-yellow-100 text-yellow-800', icon: '\u26A0\uFE0F' },
            }[category];

            return (
              <div key={category}>
                <h3 className="text-sm font-medium mb-2">
                  {config.icon} {config.label} Sources ({sources.length})
                </h3>
                <div className="flex flex-wrap gap-2">
                  {sources.map((source) => (
                    <Badge key={source.name} variant="secondary" className={`text-xs ${config.color}`} title={source.notes}>
                      {source.name}
                    </Badge>
                  ))}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Special Scenarios */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Special Scenarios</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SPECIAL_SCENARIOS.map((scenario) => (
              <div key={scenario.title} className="border rounded-lg p-4">
                <h4 className="font-medium text-sm">{scenario.title}</h4>
                <p className="text-xs text-slate-500 mt-1">{scenario.description}</p>
                <ul className="list-disc list-inside text-xs text-slate-600 space-y-1 mt-2">
                  {scenario.rules.map((rule, i) => (
                    <li key={i}>{rule}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Mandatory Source Audit */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Mandatory Source Audit (3-Part)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Object.values(MANDATORY_SOURCE_AUDIT).map((part, i) => (
              <div key={part.title} className="flex gap-3 items-start">
                <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">
                  {String.fromCharCode(65 + i)}
                </div>
                <div>
                  <p className="font-medium text-sm">{part.title}</p>
                  <p className="text-xs text-slate-600">{part.description}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
