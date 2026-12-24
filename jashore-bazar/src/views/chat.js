import { html, raw, formatDate, formatClock, timeAgo, groupBd } from '../util.js';
import { page, icon, empty } from './layout.js';
import { adUrl, priceText } from './cards.js';

const face = (c, u) => (u.avatar ? html`<img class="ava" src="${c.photo(u.avatar)}" alt="" width="48" height="48">` : html`<span class="ava" aria-hidden="true">${[...(u.name || '?')][0]}</span>`);
export function messageHtml(c, m, me) {
  return html`<li class="msg ${m.sender_id === me ? 'out' : 'in'}${m.kind === 'offer' ? ' msg-offer' : ''}" data-mid="${m.id}">${m.kind === 'offer' ? html`<p><small>${c.L('দাম বলেছেন', 'Offer')}</small><b>৳${c.n(groupBd(m.amount))}</b></p>` : html`<p>${m.body}</p>`}<time>${formatClock(m.created_at, c.lang)}</time></li>`;
}
export function thread(c, msgs, me) {
  let day = '';
  return msgs.map((m) => { const d = formatDate(m.created_at, c.lang, { day: 'numeric', month: 'long' }), head = d !== day ? html`<li class="day">${d}</li>` : ''; day = d; return html`${head}${messageHtml(c, m, me)}`; });
}
const list = (c, rows, cur) => html`<ul class="convs">${rows.map((r) => html`<li><a href="/chat/${r.id}" class="${r.unread ? 'fresh' : ''}" ${cur === r.id ? raw('aria-current="true"') : ''}>${face(c, { name: r.other_name, avatar: r.other_avatar })}<span class="conv-t"><b>${r.other_name}</b><small class="conv-ad">${r.title ?? c.L('মুছে ফেলা বিজ্ঞাপন', 'Deleted ad')}</small><small>${r.last_text?.startsWith('৳') ? c.n(r.last_text) : r.last_text}</small></span><span class="conv-r"><time>${timeAgo(r.last_at, c.lang)}</time>${r.unread ? html`<span class="badge">${c.n(r.unread)}</span>` : ''}</span></a></li>`)}</ul>`;

export function inboxView(c, { rows }) {
  return page(c, { title: c.L('মেসেজ', 'Messages'), noindex: true, foot: false, cls: 'chat', scripts: ['chat'], body: html`<div class="wrap narrow"><h1>${c.L('মেসেজ', 'Messages')}</h1>${rows.length ? list(c, rows) : empty(c, { ic: 'chat-circle-dots', title: c.L('এখনো কোনো মেসেজ নেই', 'No messages yet'), text: c.L('কোনো বিজ্ঞাপনে "মেসেজ দিন" চাপলে কথা এখানে থাকবে।', 'Press "Message" on an ad and the conversation appears here.'), href: '/search', action: c.L('বিজ্ঞাপন দেখুন', 'Browse ads') })}</div>` });
}
export function chatView(c, { rows, conv, other, l, msgs, blocked, iAmBuyer }) {
  const { L } = c;
  const quick = iAmBuyer ? [L('এটা কি এখনো আছে?', 'Is it still available?'), L('শেষ দাম কত?', 'What is your last price?'), L('কোথায় গিয়ে দেখা যাবে?', 'Where can I see it?')] : [L('হ্যাঁ, এখনো আছে।', 'Yes, it is available.'), L('দাম আলোচনা করা যাবে।', 'The price is negotiable.'), L('বিক্রি হয়ে গেছে।', 'It is sold.')];
  return page(c, { title: other.name, noindex: true, foot: false, tabs: false, cls: 'chat chat-open', scripts: ['chat'], body: html`<div class="wrap chat-in"><aside class="chat-list"><h2>${L('মেসেজ', 'Messages')}</h2>${list(c, rows, conv.id)}</aside>
  <section class="chat-main" data-conv="${conv.id}" data-me="${c.user.id}">
    <header class="chat-head"><a class="iconbtn chat-back" href="/chat" aria-label="${L('সব মেসেজ', 'All messages')}">${icon(c, 'arrow-left')}</a><a class="chat-who" href="/u/${other.id}">${face(c, other)}<b>${other.name}</b></a>
      ${l ? html`<a class="chat-ad" href="${adUrl(l)}">${l.photo ? html`<img src="${c.photo(l.photo)}" alt="" width="56" height="42">` : ''}<span><b>${priceText(c, l)}</b><small>${l.title}</small></span></a>` : ''}</header>
    <ol class="msgs" data-msgs aria-live="polite">${thread(c, msgs, c.user.id)}</ol>
    ${blocked ? html`<p class="banner">${icon(c, 'prohibit')}<span>${L('এই আলাপে আর মেসেজ পাঠানো যাবে না।', 'Messages are closed in this conversation.')}</span></p>` : html`<div class="chat-foot">${msgs.length < 3 ? html`<div class="quick">${quick.map((q) => html`<button type="button" class="chip" data-quick>${q}</button>`)}</div>` : ''}
    <form class="send" method="post" action="/chat/${conv.id}" data-send><textarea name="body" rows="1" maxlength="2000" required placeholder="${L('মেসেজ লিখুন', 'Write a message')}" aria-label="${L('মেসেজ', 'Message')}"></textarea><button class="btn btn-go" type="submit" aria-label="${L('পাঠান', 'Send')}">${icon(c, 'paper-plane-right-fill')}</button></form></div>`}
  </section></div>` });
}
