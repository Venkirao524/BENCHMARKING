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
import {
  CONTACT_FIELD_RULES,
  MANDATORY_BUSINESS_RULES,
  LINKEDIN_VALIDATION_TIERS,
  CONSISTENCY_CHECKS,
  COMMENT_TEMPLATES,
} from '@/lib/rules/contact-rules';

export default function ContactRulesPage() {
  const [search, setSearch] = useState('');

  const filteredRules = search
    ? CONTACT_FIELD_RULES.filter(
        r =>
          r.field.toLowerCase().includes(search.toLowerCase()) ||
          r.description.toLowerCase().includes(search.toLowerCase())
      )
    : CONTACT_FIELD_RULES;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Contact Benchmarking Rules</h1>
          <p className="text-slate-500 text-sm mt-1">
            Complete validation rules from the contacts-benchmarking skill
          </p>
        </div>
        <Link href="/contacts">
          <Button variant="outline" size="sm">Back to Contacts</Button>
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

      {/* LinkedIn Validation Tiers */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">LinkedIn 3-Tier Validation</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {LINKEDIN_VALIDATION_TIERS.map((tier) => (
            <div key={tier.tier} className="border rounded-lg p-4">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="default">Tier {tier.tier}</Badge>
                <h4 className="font-medium text-sm">{tier.title}</h4>
              </div>
              <p className="text-xs text-slate-500">{tier.description}</p>
              <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1 mt-2">
                {tier.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            </div>
          ))}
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
                  {rule.field}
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
                    {rule.nullCriteria && (
                      <div className="p-2 rounded bg-gray-50">
                        <p className="font-medium text-gray-800 text-xs">Null</p>
                        <p className="text-xs text-gray-600 mt-1">{rule.nullCriteria}</p>
                      </div>
                    )}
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

      {/* 8 Mandatory Business Rules */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">8 Mandatory Business Rules (Non-Negotiable)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {MANDATORY_BUSINESS_RULES.map((rule) => (
              <div key={rule.id} className="flex gap-3 items-start border rounded-lg p-3">
                <div className="w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                  {rule.id}
                </div>
                <div>
                  <p className="font-medium text-sm">{rule.title}</p>
                  <p className="text-xs text-slate-600 mt-1">{rule.description}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Consistency Checks */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Consistency Cross-Checks</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {CONSISTENCY_CHECKS.map((check, i) => (
              <li key={i} className="flex gap-2 items-start text-sm">
                <span className="text-slate-400 mt-0.5">&#8226;</span>
                <span className="text-slate-700">{check}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* Source Guidelines */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Source Guidelines</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {(['approved', 'prohibited', 'neutral'] as const).map((category) => {
            const sources = SOURCE_LIST.filter(s => s.category === category);
            const config = {
              approved: { label: 'Approved', color: 'bg-green-100 text-green-800', icon: '\u2705' },
              prohibited: { label: 'Prohibited', color: 'bg-red-100 text-red-800', icon: '\u274C' },
              neutral: { label: 'Neutral', color: 'bg-yellow-100 text-yellow-800', icon: '\u26A0\uFE0F' },
            }[category];

            return (
              <div key={category}>
                <h3 className="text-sm font-medium mb-2">{config.icon} {config.label} ({sources.length})</h3>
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

      {/* Comment Templates */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Standard Comment Templates</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {Object.entries(COMMENT_TEMPLATES).map(([key, template]) => (
              <div key={key} className="border rounded p-2">
                <p className="text-xs font-medium text-slate-700">
                  {key.replace(/([A-Z])/g, ' $1').replace(/^./, s => s.toUpperCase())}
                </p>
                <p className="text-xs text-slate-500 mt-1 italic">&quot;{template}&quot;</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
