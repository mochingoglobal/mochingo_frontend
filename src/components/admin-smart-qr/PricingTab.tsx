'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import { LEVEL_INFO, SMART_LEVELS, type SmartLevel, type Term } from '@/lib/smartQrApi';
import { Busy, Check, Field, Message, State, adminSmart, card, chip, danger, input, muted, primary, row, secondary, useAction, type AutoOffer, type Settings } from './shared';

export default function PricingTab() {
    const settings = useQuery({ queryKey: ['admin-smart', 'settings'], queryFn: adminSmart.settings, refetchOnWindowFocus: false });
    if (!settings.data) return <State query={settings} />;
    // Each section keeps its own draft and saves only its own part.
    return (
        <div className="space-y-5">
            <TermsAndSlabs key={`ts-${JSON.stringify([settings.data.terms, settings.data.slab_minimums])}`} settings={settings.data} />
            <PriceGrid key={`pg-${JSON.stringify([settings.data.prices, settings.data.terms, settings.data.slab_minimums])}`} settings={settings.data} />
            <Offers key={`of-${JSON.stringify(settings.data.auto_offers)}`} settings={settings.data} />
            <TaxAndPolicy key={`tx-${JSON.stringify([settings.data.tax, settings.data.policy_text])}`} settings={settings.data} />
        </div>
    );
}

function SaveBar({ action, onSave, label }: { action: ReturnType<typeof useAction>; onSave: () => void; label: string }) {
    return (
        <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" className={primary} disabled={action.busy} onClick={onSave}><Busy on={action.busy} /> {label}</button>
            <Message value={action.message} />
        </div>
    );
}

function TermsAndSlabs({ settings }: { settings: Settings }) {
    const action = useAction();
    const [terms, setTerms] = useState<Term[]>(settings.terms);
    const [slabs, setSlabs] = useState(settings.slab_minimums.join(', '));
    const edit = (i: number, patch: Partial<Term>) => setTerms(terms.map((t, j) => (j === i ? { ...t, ...patch } : t)));

    return (
        <section className={card}>
            <h2 className="text-lg font-black">Terms and quantity slabs</h2>
            <p className={`mt-1 text-sm ${muted}`}>Customers choose a term. Switch one off to hide it.</p>
            <div className="mt-4 space-y-2">
                {terms.map((t, i) => (
                    <div key={i} className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[1fr_90px_130px_90px_44px]">
                        <input className={input} aria-label="Term name" value={t.label} maxLength={30} onChange={(e) => edit(i, { label: e.target.value })} />
                        <input className={input} aria-label="Term length" type="number" min={1} value={t.value || ''} onChange={(e) => edit(i, { value: Number(e.target.value) })} />
                        <select className={input} aria-label="Term unit" value={t.unit} onChange={(e) => edit(i, { unit: e.target.value as Term['unit'] })}>
                            <option value="day">days</option><option value="month">months</option><option value="year">years</option>
                        </select>
                        <Check label="On" checked={t.active} onChange={(active) => edit(i, { active })} />
                        <button type="button" aria-label={`Remove ${t.label}`} className={`${danger} !px-0`} onClick={() => setTerms(terms.filter((_, j) => j !== i))}><Trash2 size={15} /></button>
                    </div>
                ))}
            </div>
            <button type="button" className={`mt-3 ${secondary}`} onClick={() => setTerms([...terms, { key: '', label: '', unit: 'month', value: 2, active: true }])}>
                <Plus size={15} /> Add term
            </button>
            <div className="mt-5 max-w-md">
                <Field label="Quantity slabs start at" hint="For example 1, 10, 50, 1000 means: 1–9, 10–49, 50–999 and 1000 or more. The whole order gets its slab's price.">
                    <input className={input} value={slabs} onChange={(e) => setSlabs(e.target.value)} />
                </Field>
            </div>
            <SaveBar
                action={action} label="Save terms and slabs"
                onSave={() => action.run(() => adminSmart.saveSettings({
                    terms,
                    slab_minimums: slabs.split(/[,\s]+/).filter(Boolean).map(Number),
                }), 'Saved. Set prices for any new term or slab below.')}
            />
        </section>
    );
}

const cellKey = (min: number, level: string, term: string) => `${min}|${level}|${term}`;

function PriceGrid({ settings }: { settings: Settings }) {
    const action = useAction();
    const slabs = [...settings.slab_minimums].sort((a, b) => a - b);
    const [slab, setSlab] = useState(slabs[0]);
    const [values, setValues] = useState<Record<string, string>>(() =>
        Object.fromEntries(settings.prices.map((p) => [cellKey(p.min_qty, p.level, p.term_key), String(p.price)])));
    const [percent, setPercent] = useState('10');
    const slabName = (min: number, i: number) => (slabs[i + 1] ? `${min}–${slabs[i + 1] - 1} QR` : `${min}+ QR`);

    const fillFromFirst = () => {
        const next = { ...values };
        for (const level of SMART_LEVELS) for (const t of settings.terms) {
            const base = values[cellKey(slabs[0], level, t.key)];
            if (base) next[cellKey(slab, level, t.key)] = String(Math.round(Number(base) * (100 - Number(percent))) / 100);
        }
        setValues(next);
    };

    const save = () => {
        const prices = Object.entries(values).flatMap(([key, value]) => {
            const [min, level, term_key] = key.split('|');
            if (value === '' || !slabs.includes(Number(min)) || !settings.terms.some((t) => t.key === term_key)) return [];
            return [{ min_qty: Number(min), level: level as SmartLevel, term_key, price: Number(value) }];
        });
        return action.run(() => adminSmart.saveSettings({ prices }), 'Price grid saved. Existing purchases keep their prices.');
    };

    return (
        <section className={card}>
            <h2 className="text-lg font-black">Price grid (₹ per QR code)</h2>
            <p className={`mt-1 text-sm ${muted}`}>One price for each slab, type and term. An empty box means that choice cannot be bought.</p>
            <div className="mt-4 flex flex-wrap gap-2">
                {slabs.map((min, i) => <button key={min} type="button" className={chip(slab === min)} onClick={() => setSlab(min)}>{slabName(min, i)}</button>)}
            </div>
            {slab !== slabs[0] && (
                <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                    <span>Fill this slab from the first slab, minus</span>
                    <input className={`${input} !w-20`} aria-label="Percent lower" type="number" min={0} max={100} value={percent} onChange={(e) => setPercent(e.target.value)} />
                    <span>%</span>
                    <button type="button" className={secondary} onClick={fillFromFirst}>Fill</button>
                </div>
            )}
            <div className="mt-4 space-y-3">
                {settings.terms.map((t) => (
                    <fieldset key={t.key} className={row}>
                        <legend className="px-1 text-sm font-bold">{t.label}{!t.active && ' (off)'}</legend>
                        <div className="grid gap-3 sm:grid-cols-3">
                            {SMART_LEVELS.map((level) => (
                                <Field key={level} label={LEVEL_INFO[level].name}>
                                    <input
                                        className={input} type="number" min={0} step="0.01" inputMode="decimal" placeholder="Not sold"
                                        value={values[cellKey(slab, level, t.key)] ?? ''}
                                        onChange={(e) => setValues({ ...values, [cellKey(slab, level, t.key)]: e.target.value })}
                                    />
                                </Field>
                            ))}
                        </div>
                    </fieldset>
                ))}
            </div>
            <SaveBar action={action} onSave={save} label="Save price grid" />
        </section>
    );
}

function TermPicker({ terms, value, onChange }: { terms: Term[]; value: string[]; onChange: (v: string[]) => void }) {
    return (
        <div>
            <p className="text-sm font-semibold">Terms (none ticked means all)</p>
            <div className="flex flex-wrap gap-x-4">
                {terms.map((t) => (
                    <Check key={t.key} label={t.label} checked={value.includes(t.key)} onChange={(on) => onChange(on ? [...value, t.key] : value.filter((k) => k !== t.key))} />
                ))}
            </div>
        </div>
    );
}
export { TermPicker };

function Offers({ settings }: { settings: Settings }) {
    const action = useAction();
    const [offers, setOffers] = useState<AutoOffer[]>(settings.auto_offers);
    const edit = (i: number, patch: Partial<AutoOffer>) => setOffers(offers.map((o, j) => (j === i ? { ...o, ...patch } : o)));
    return (
        <section className={card}>
            <h2 className="text-lg font-black">Automatic offers</h2>
            <p className={`mt-1 text-sm ${muted}`}>Applied without a code to new purchases. If several match, the biggest one is used.</p>
            <div className="mt-4 space-y-3">
                {offers.map((o, i) => (
                    <div key={i} className={`${row} space-y-3`}>
                        <div className="grid gap-3 sm:grid-cols-4">
                            <Field label="Name"><input className={input} value={o.name} maxLength={60} onChange={(e) => edit(i, { name: e.target.value })} /></Field>
                            <Field label="Type">
                                <select className={input} value={o.type} onChange={(e) => edit(i, { type: e.target.value as AutoOffer['type'] })}>
                                    <option value="percent">Percent off</option><option value="fixed">₹ off</option>
                                </select>
                            </Field>
                            <Field label="Value"><input className={input} type="number" min={0} value={o.value || ''} onChange={(e) => edit(i, { value: Number(e.target.value) })} /></Field>
                            <Field label="Minimum QR codes"><input className={input} type="number" min={1} value={o.min_qty || ''} onChange={(e) => edit(i, { min_qty: Number(e.target.value) })} /></Field>
                        </div>
                        <TermPicker terms={settings.terms} value={o.term_keys} onChange={(term_keys) => edit(i, { term_keys })} />
                        <div className="flex justify-between">
                            <Check label="On" checked={o.active} onChange={(active) => edit(i, { active })} />
                            <button type="button" className={danger} onClick={() => setOffers(offers.filter((_, j) => j !== i))}><Trash2 size={15} /> Remove</button>
                        </div>
                    </div>
                ))}
            </div>
            <button type="button" className={`mt-3 ${secondary}`} onClick={() => setOffers([...offers, { name: '', type: 'percent', value: 10, term_keys: [], min_qty: 1, active: true }])}>
                <Plus size={15} /> Add offer
            </button>
            <SaveBar action={action} label="Save offers" onSave={() => action.run(() => adminSmart.saveSettings({ auto_offers: offers }), 'Offers saved.')} />
        </section>
    );
}

function TaxAndPolicy({ settings }: { settings: Settings }) {
    const action = useAction();
    const [tax, setTax] = useState(settings.tax);
    const [policy, setPolicy] = useState(settings.policy_text);
    const textField = (key: 'name' | 'business_name' | 'gstin' | 'hsn' | 'invoice_prefix' | 'address', label: string) => (
        <Field label={label}><input className={input} value={tax[key] ?? ''} onChange={(e) => setTax({ ...tax, [key]: e.target.value })} /></Field>
    );
    return (
        <section className={card}>
            <h2 className="text-lg font-black">GST, invoices and purchase policy</h2>
            <div className="mt-3 flex flex-wrap gap-x-6">
                <Check label="Charge tax" checked={tax.enabled} onChange={(enabled) => setTax({ ...tax, enabled })} />
                <Check label="Prices already include tax" checked={tax.inclusive} onChange={(inclusive) => setTax({ ...tax, inclusive })} />
                <Check label="Ask customers for company name and GSTIN" checked={tax.ask_customer_gstin} onChange={(ask_customer_gstin) => setTax({ ...tax, ask_customer_gstin })} />
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
                {textField('name', 'Tax name')}
                <Field label="Tax rate (%)"><input className={input} type="number" min={0} max={100} step="0.01" value={tax.rate} onChange={(e) => setTax({ ...tax, rate: Number(e.target.value) })} /></Field>
                {textField('hsn', 'HSN / SAC code')}
                {textField('business_name', 'Business name')}
                {textField('gstin', 'Your GSTIN')}
                {textField('invoice_prefix', 'Invoice number prefix')}
                <div className="sm:col-span-3">{textField('address', 'Business address')}</div>
            </div>
            <div className="mt-4">
                <Field label="Purchase policy shown at checkout">
                    <textarea className={`${input} !h-28 py-2`} value={policy} maxLength={2000} onChange={(e) => setPolicy(e.target.value)} />
                </Field>
            </div>
            <SaveBar action={action} label="Save tax and policy" onSave={() => action.run(() => adminSmart.saveSettings({ tax, policy_text: policy }), 'Saved.')} />
        </section>
    );
}
