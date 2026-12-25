import type { CatalogTemplate } from '@/types/card-studio.types';

/**
 * A small stylised picture of a template, built from its registry colours. It is a design preview, not the
 * live renderer: premium renderers arrive in later phases.
 */
export default function TemplateThumb({ template, large = false }: { template: Pick<CatalogTemplate, 'key' | 'palette' | 'name'>; large?: boolean }) {
    const [a = '#EEE', b = '#999', c = '#222'] = template.palette;
    const dark = template.key === 'nocturne' || template.key === 'pulse';
    const bg = template.key === 'classic' ? '#FAF6F0' : dark ? c : a;
    const ink = dark ? '#FFFFFF' : template.key === 'classic' ? '#111111' : c;
    const accent = template.key === 'classic' ? a : dark ? b : b;
    const cover = ['breeze', 'atlas', 'muse'].includes(template.key);
    return (
        <div className={`${large ? 'w-56' : 'w-full'} aspect-[3/4] rounded-xl overflow-hidden border border-black/10 relative mx-auto`} style={{ backgroundColor: bg }} aria-label={`${template.name} design preview`}>
            {cover && <div className="h-[34%]" style={{ backgroundColor: accent }} />}
            <div className={`absolute left-1/2 -translate-x-1/2 ${cover ? 'top-[24%]' : 'top-[12%]'} w-[26%] aspect-square rounded-full border-2`} style={{ backgroundColor: dark ? b : '#fff', borderColor: bg }} />
            <div className={`absolute inset-x-[14%] ${cover ? 'top-[50%]' : 'top-[38%]'} space-y-[5%]`}>
                <div className="h-2 rounded-full mx-auto w-3/5" style={{ backgroundColor: ink }} />
                <div className="h-1.5 rounded-full mx-auto w-2/5 opacity-50" style={{ backgroundColor: ink }} />
                {[0, 1, 2].map((i) => <div key={i} className="h-3 rounded-md mt-2" style={{ backgroundColor: i === 0 ? accent : ink, opacity: i === 0 ? 1 : 0.12 }} />)}
            </div>
        </div>
    );
}
