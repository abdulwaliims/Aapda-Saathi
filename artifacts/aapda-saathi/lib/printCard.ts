import { Platform } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { FamilyPlan } from '@workspace/api-client-react';
import { DICTS, isRtl, LANG_NAMES, type Lang } from './i18n';
import type { ProfileDraft } from '@/context/AppContext';

const esc = (s: unknown) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Card is rendered in the plan's own language so text and labels match. */
export function buildCardHtml(plan: FamilyPlan, profile: ProfileDraft | null) {
  const lang = plan.language as Lang;
  const d = DICTS[lang];
  const dir = isRtl(lang) ? 'rtl' : 'ltr';
  const hh = profile
    ? [
        `${d.adults}: ${profile.adults}`,
        `${d.children}: ${profile.children}`,
        `${d.elderly}: ${profile.elderly}`,
        `${d.disabled}: ${profile.disabled}`,
        `${d.pets}: ${profile.pets}`,
        `${d.floor}: ${profile.floor}`,
      ].map(esc).join(' &middot; ')
    : '';
  const sections = plan.sections
    .map(
      (s) => `<section><h2>${esc(s.title || d[`sec_${s.key}` as const])}</h2><ul>${s.items
        .map((i) => `<li><span class="box"></span>${esc(i)}</li>`)
        .join('')}</ul></section>`,
    )
    .join('');
  return `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(d.appName)}</title>
<style>
@page{size:A4;margin:12mm}
*{box-sizing:border-box}
body{font-family:'Noto Naskh Arabic','Noto Sans Arabic',system-ui,sans-serif;color:#0F2742;margin:0;font-size:11.5px;line-height:1.55}
.head{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:3px solid #1D5FA8;padding-bottom:6px;margin-bottom:8px}
h1{margin:0;font-size:22px;color:#0F3D73}
.meta{font-size:10px;color:#5B6E85}
.nums{display:flex;gap:8px;margin:8px 0}
.num{flex:1;border:2px solid #B3121F;border-radius:8px;padding:6px 10px}
.num b{font-size:20px;color:#B3121F;display:block;direction:ltr}
.grid{columns:2;column-gap:14px}
section{break-inside:avoid;margin-bottom:8px;border:1px solid #D5E0EB;border-radius:8px;padding:6px 10px}
h2{font-size:13.5px;margin:0 0 4px;color:#1D5FA8}
ul{list-style:none;margin:0;padding:0}
li{display:flex;gap:6px;align-items:flex-start;margin:2px 0}
.box{flex:none;width:10px;height:10px;border:1.5px solid #0F2742;border-radius:2px;margin-top:4px}
.foot{margin-top:6px;font-size:9.5px;color:#5B6E85;border-top:1px solid #D5E0EB;padding-top:4px}
</style></head><body>
<div class="head"><div><h1>${esc(d.appName)} &middot; ${esc(d.planTitle)}</h1><div class="meta">${hh}</div></div>
<div class="meta">${esc(d.createdOn)}: ${esc(plan.createdAt.slice(0, 10))} &middot; ${esc(LANG_NAMES[lang][lang])}</div></div>
<div class="nums">
<div class="num">${esc(d.call1122Sub)}<b>1122</b></div>
<div class="num">${esc(d.call1700Sub)}<b>1700</b><span class="meta">${esc(d.callNote)}</span></div>
</div>
<div class="grid">${sections}</div>
<div class="foot">${esc(d.footerNote)}</div>
</body></html>`;
}

export async function printCard(plan: FamilyPlan, profile: ProfileDraft | null) {
  const html = buildCardHtml(plan, profile);
  if (Platform.OS === 'web') {
    const iframe = document.createElement('iframe');
    iframe.setAttribute('aria-hidden', 'true');
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(iframe);
    const doc = iframe.contentDocument;
    if (!doc || !iframe.contentWindow) throw new Error('print');
    doc.open();
    doc.write(html);
    doc.close();
    await new Promise((r) => setTimeout(r, 350));
    iframe.contentWindow.focus();
    iframe.contentWindow.print();
    setTimeout(() => iframe.remove(), 2000);
    return;
  }
  const { uri } = await Print.printToFileAsync({ html });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
  } else {
    await Print.printAsync({ uri });
  }
}
