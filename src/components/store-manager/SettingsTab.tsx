'use client';

import { useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Download, ExternalLink } from 'lucide-react';
import type { MediaView, StoreView } from '@/types/store.types';
import { enquiryMessage, friendlyError, type StoreClient } from '@/lib/storeApi';
import { Btn, Card, Field, SwitchRow, inputCls, textareaCls } from '@/components/store/kit';
import ImageUploader from './ImageUploader';
import { CurrencyPicker, PhoneField } from '@/components/store/inputs';

interface Props {
    client: StoreClient;
    store: StoreView;
    canEdit: boolean;
    flash: (text: string, tone?: 'ok' | 'bad') => void;
    onStore: (s: StoreView) => void;
}

export default function SettingsTab({ client, store, canEdit, flash, onStore }: Props) {
    const [profile, setProfile] = useState({
        name: store.name,
        description: store.description,
        phone: store.phone,
        whatsapp: store.whatsapp,
        address: store.address,
        currency: store.currency,
    });
    const [logo, setLogo] = useState<MediaView[]>(store.logo ? [store.logo] : []);
    const [enq, setEnq] = useState({ ...store.settings.enquiry });
    const [fd, setFd] = useState({ category: true, brand: true, price: true, availability: true, ...(store.settings.filters || {}) });
    const [busy, setBusy] = useState<'profile' | 'enquiry' | 'filters' | null>(null);

    const saveProfile = async () => {
        setBusy('profile');
        try {
            let next = await client.updateProfile(profile);
            const logoId = logo[0]?.id || null;
            if (logoId !== (store.logo?.id || null)) next = await client.setLogo(logoId);
            onStore(next);
            flash('Store details saved');
        } catch (err) {
            flash(friendlyError(err), 'bad');
        } finally {
            setBusy(null);
        }
    };

    const saveEnquiry = async () => {
        setBusy('enquiry');
        try {
            onStore(await client.updateEnquiry(enq));
            flash('Enquiry settings saved');
        } catch (err) {
            flash(friendlyError(err), 'bad');
        } finally {
            setBusy(null);
        }
    };

    const saveFilters = async () => {
        setBusy('filters');
        try {
            onStore(await client.updateFilterDisplay(fd));
            flash('Filter choices saved');
        } catch (err) {
            flash(friendlyError(err), 'bad');
        } finally {
            setBusy(null);
        }
    };

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(store.public_url);
            flash('Link copied');
        } catch {
            flash('Could not copy. Select the link and copy it.', 'bad');
        }
    };

    const downloadQr = async () => {
        try {
            const url = await QRCode.toDataURL(store.public_url, { width: 1000, margin: 3, errorCorrectionLevel: 'M' });
            const a = document.createElement('a');
            a.href = url;
            a.download = `${store.slug}-qr.png`;
            a.click();
        } catch {
            flash('Could not make the QR image.', 'bad');
        }
    };

    const sample = enquiryMessage(enq.template, { name: 'Full-face helmet', price: 4500, offer_price: null }, store.currency, store.public_url);

    return (
        <div className="space-y-4">
            <h2 className="text-xl font-bold text-mochingo-warm-oat">Settings</h2>

            <Card>
                <h3 className="text-lg font-bold text-mochingo-warm-oat">Share your store</h3>
                <p className="mt-1 break-all rounded-xl bg-white/[0.05] px-3.5 py-3 text-sm text-mochingo-warm-oat/85">{store.public_url}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                    <Btn variant="ghost" size="sm" onClick={copy}>
                        <Copy className="h-4 w-4" aria-hidden /> Copy link
                    </Btn>
                    <Btn variant="ghost" size="sm" onClick={downloadQr}>
                        <Download className="h-4 w-4" aria-hidden /> Download QR
                    </Btn>
                    <a href={store.public_url} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-2 rounded-full border border-white/15 px-4 text-[13px] font-semibold text-mochingo-warm-oat hover:bg-white/[0.05]">
                        <ExternalLink className="h-4 w-4" aria-hidden /> Open store
                    </a>
                </div>
            </Card>

            <Card>
                <h3 className="mb-4 text-lg font-bold text-mochingo-warm-oat">Store details</h3>
                <div className="space-y-4">
                    <Field label="Logo">
                        <ImageUploader client={client} purpose="logo" images={logo} max={1} onChange={setLogo} onError={(m) => flash(m, 'bad')} label="Add logo" />
                    </Field>
                    <Field label="Store name">
                        <input className={inputCls} value={profile.name} maxLength={100} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
                    </Field>
                    <Field label="About your store" hint="Shown under the name. Optional.">
                        <textarea className={textareaCls} value={profile.description} maxLength={600} onChange={(e) => setProfile({ ...profile, description: e.target.value })} />
                    </Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <p className="mb-1.5 text-[13px] font-semibold text-mochingo-warm-oat/80">Phone number</p>
                            <PhoneField value={profile.phone} onChange={(v) => setProfile({ ...profile, phone: v })} ariaLabel="Phone number" />
                            <p className="mt-1.5 text-xs text-mochingo-warm-oat/45">Customers tap this to call you.</p>
                        </div>
                        <div>
                            <p className="mb-1.5 text-[13px] font-semibold text-mochingo-warm-oat/80">WhatsApp number</p>
                            <PhoneField value={profile.whatsapp} onChange={(v) => setProfile({ ...profile, whatsapp: v })} ariaLabel="WhatsApp number" />
                            <p className="mt-1.5 text-xs text-mochingo-warm-oat/45">Leave empty if it is the same as your phone.</p>
                        </div>
                    </div>
                    <Field label="Address">
                        <input className={inputCls} value={profile.address} maxLength={300} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
                    </Field>
                    <div>
                        <p className="mb-1.5 text-[13px] font-semibold text-mochingo-warm-oat/80">Currency</p>
                        <CurrencyPicker value={profile.currency} onChange={(v) => setProfile({ ...profile, currency: v })} />
                        <p className="mt-1.5 text-xs text-mochingo-warm-oat/45">Every price in your store uses this currency.</p>
                    </div>
                    <Btn onClick={saveProfile} busy={busy === 'profile'} disabled={!canEdit || !profile.name.trim() || profile.currency.length !== 3}>
                        Save details
                    </Btn>
                </div>
            </Card>

            <Card>
                <h3 className="text-lg font-bold text-mochingo-warm-oat">WhatsApp enquiry</h3>
                {!store.features.whatsapp_enquiry ? (
                    <p className="mt-1.5 text-sm leading-relaxed text-mochingo-warm-oat/55">This is not on your plan yet. Ask Mochingo to switch it on, and customers can message you about any product with one tap.</p>
                ) : (
                    <div className="mt-3 space-y-4">
                        <div className="divide-y divide-white/8 rounded-2xl border border-white/10 px-4">
                            <SwitchRow title="Show an enquiry button" description="Customers tap it to message you on WhatsApp about a product." checked={enq.enabled} onChange={(v) => setEnq({ ...enq, enabled: v })} />
                            {enq.enabled && (
                                <>
                                    <SwitchRow title="On product cards" checked={enq.show_on_card} onChange={(v) => setEnq({ ...enq, show_on_card: v })} />
                                    <SwitchRow title="On the product page" checked={enq.show_on_detail} onChange={(v) => setEnq({ ...enq, show_on_detail: v })} />
                                    <SwitchRow title="Floating chat button" description="A button that stays on screen while customers browse." checked={enq.floating} onChange={(v) => setEnq({ ...enq, floating: v })} />
                                </>
                            )}
                        </div>
                        {enq.enabled && (
                            <>
                                <div>
                                    <p className="mb-1.5 text-[13px] font-semibold text-mochingo-warm-oat/80">WhatsApp number that receives enquiries</p>
                                    <PhoneField value={enq.number} onChange={(v) => setEnq({ ...enq, number: v })} ariaLabel="Enquiry WhatsApp number" />
                                </div>
                                <Field label="Message" hint="Use {product} and {price}. They are replaced for each product.">
                                    <textarea className={textareaCls} value={enq.template} maxLength={300} onChange={(e) => setEnq({ ...enq, template: e.target.value })} />
                                </Field>
                                <div className="rounded-2xl bg-white/[0.05] p-4">
                                    <p className="mb-1.5 text-xs font-semibold text-mochingo-warm-oat/55">What a customer sends</p>
                                    <p className="whitespace-pre-wrap break-words text-sm text-mochingo-warm-oat/90">{sample}</p>
                                </div>
                            </>
                        )}
                        <Btn onClick={saveEnquiry} busy={busy === 'enquiry'} disabled={!canEdit}>
                            Save enquiry settings
                        </Btn>
                    </div>
                )}
            </Card>

            <Card>
                <h3 className="text-lg font-bold text-mochingo-warm-oat">Filters on your store</h3>
                {!store.features.store_filters ? (
                    <p className="mt-1.5 text-sm leading-relaxed text-mochingo-warm-oat/55">Store filters are not on your plan, so customers see your products without a filter panel. Ask Mochingo to switch them on.</p>
                ) : (
                    <div className="mt-3 space-y-4">
                        <p className="text-sm leading-relaxed text-mochingo-warm-oat/55">Choose which filters customers see beside your products. If you turn them all off (and have no custom filters), the filter panel is hidden.</p>
                        <div className="divide-y divide-white/8 rounded-2xl border border-white/10 px-4">
                            <SwitchRow title="Category" description="Tick one or more categories." checked={fd.category} onChange={(v) => setFd({ ...fd, category: v })} />
                            <SwitchRow title="Brand" description="Tick brands, with a search box when there are many." checked={fd.brand} onChange={(v) => setFd({ ...fd, brand: v })} />
                            <SwitchRow title="Price range" description="A slider and two boxes for the lowest and highest price." checked={fd.price} onChange={(v) => setFd({ ...fd, price: v })} />
                            <SwitchRow title="Availability" description="In stock and out of stock." checked={fd.availability} onChange={(v) => setFd({ ...fd, availability: v })} />
                        </div>
                        <p className="text-xs text-mochingo-warm-oat/45">Your own filters, like Size or Engine, are made in the Categories tab and always show when you have them.</p>
                        <Btn onClick={saveFilters} busy={busy === 'filters'} disabled={!canEdit}>
                            Save filter choices
                        </Btn>
                    </div>
                )}
            </Card>
        </div>
    );
}
