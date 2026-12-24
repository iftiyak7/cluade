import { inboxView, chatView, messageHtml } from '../views/chat.js';
import { priceText } from '../views/cards.js';
import { CARD_COLS } from '../search.js';
import { cleanText, parseNumber, nowSec, groupBd } from '../util.js';

export default async function chatRoutes(app) {
  const { db, view, limit, notify, listings } = app.jb, needUser = { preHandler: app.needUser };
  const inbox = (me) => db.all(`SELECT v.*, l.title, CASE WHEN v.buyer_id = ?1 THEN v.buyer_unread ELSE v.seller_unread END AS unread, u.id AS other_id, u.name AS other_name, u.avatar AS other_avatar
    FROM conversations v LEFT JOIN listings l ON l.id = v.listing_id JOIN users u ON u.id = CASE WHEN v.buyer_id = ?1 THEN v.seller_id ELSE v.buyer_id END
    WHERE (v.buyer_id = ?1 OR v.seller_id = ?1) AND v.last_by IS NOT NULL ORDER BY v.last_at DESC LIMIT 200`, me);
  const own = (req) => { const v = db.one('SELECT * FROM conversations WHERE id = ?', Number(req.params.id) || 0), me = req.c.user.id; return v && (v.buyer_id === me || v.seller_id === me) ? v : null; };
  const isBlocked = (a, b) => !!db.one('SELECT 1 AS ok FROM blocks WHERE (user_id = ?1 AND blocked_id = ?2) OR (user_id = ?2 AND blocked_id = ?1)', a, b);
  const markRead = (v, me) => { if (v.buyer_id === me ? v.buyer_unread : v.seller_unread) { db.run(v.buyer_id === me ? 'UPDATE conversations SET buyer_unread = 0 WHERE id = ?' : 'UPDATE conversations SET seller_unread = 0 WHERE id = ?', v.id); notify.live(me, 'unread', notify.unread(me)); } };

  /** The conversation between this buyer and the ad's seller, created when the first message is sent. */
  function open(l, buyer) {
    db.run('INSERT OR IGNORE INTO conversations(listing_id, buyer_id, seller_id, last_at, created_at) VALUES(?, ?, ?, ?, ?)', l.id, buyer.id, l.user_id, nowSec(), nowSec());
    return db.one('SELECT * FROM conversations WHERE listing_id = ? AND buyer_id = ?', l.id, buyer.id);
  }
  function send(v, from, { kind = 'text', body = '', amount = null }) {
    const now = nowSec(), to = v.buyer_id === from.id ? v.seller_id : v.buyer_id;
    const other = db.one('SELECT lang FROM users WHERE id = ?', to), line = kind === 'offer' ? `৳${groupBd(amount)}` : body.replace(/\s+/g, ' ').slice(0, 120);
    const id = db.tx(() => { const r = db.run('INSERT INTO messages(conv_id, sender_id, kind, body, amount, created_at) VALUES(?, ?, ?, ?, ?, ?)', v.id, from.id, kind, body, amount, now);
      db.run(`UPDATE conversations SET last_text = ?, last_by = ?, last_at = ?, ${to === v.buyer_id ? 'buyer_unread = buyer_unread + 1' : 'seller_unread = seller_unread + 1'} WHERE id = ?`, line, from.id, now, v.id); return Number(r.lastInsertRowid); });
    notify.live(to, 'message', { conv: v.id }); notify.live(from.id, 'message', { conv: v.id }); notify.live(to, 'unread', notify.unread(to));
    notify.push(to, { title: from.name, body: kind === 'offer' ? `${other?.lang === 'en' ? 'Offer' : 'দাম বলেছেন'} ${line}` : line, url: `/chat/${v.id}`, tag: `chat-${v.id}` });
    return db.one('SELECT * FROM messages WHERE id = ?', id);
  }
  const buyable = (req, reply, id) => { const l = listings.get(Number(id) || 0); if (!l || l.status !== 'active') { app.jb.missing(req, reply); return null; } if (l.user_id === req.c.user.id) { reply.redirect(`/ad/${l.id}`, 303); return null; } return l; };

  app.get('/chat', needUser, (req, reply) => view(reply, inboxView(req.c, { rows: inbox(req.c.user.id) })));
  app.get('/chat/new', needUser, (req, reply) => { const l = buyable(req, reply, req.query.ad); if (!l) return reply; return reply.redirect(`/chat/${open(l, req.c.user).id}`, 303); });
  app.get('/chat/:id', needUser, (req, reply) => {
    const v = own(req), me = req.c.user; if (!v) return app.jb.missing(req, reply);
    markRead(v, me.id);
    const other = db.one('SELECT id, name, avatar FROM users WHERE id = ?', v.buyer_id === me.id ? v.seller_id : v.buyer_id);
    const l = v.listing_id && db.one(`SELECT ${CARD_COLS} FROM listings l WHERE l.id = ?`, v.listing_id);
    const msgs = db.all('SELECT * FROM (SELECT * FROM messages WHERE conv_id = ? ORDER BY id DESC LIMIT 300) ORDER BY id', v.id);
    return view(reply, chatView(req.c, { rows: inbox(me.id), conv: v, other, l, msgs, blocked: isBlocked(me.id, other.id), iAmBuyer: v.buyer_id === me.id }));
  });
  app.get('/chat/:id/since/:mid', needUser, (req, reply) => {
    const v = own(req); if (!v) return reply.code(404).send(); if (req.query.read === '1') markRead(v, req.c.user.id);
    return reply.type('text/html; charset=utf-8').send(db.all('SELECT * FROM messages WHERE conv_id = ? AND id > ? ORDER BY id LIMIT 200', v.id, Number(req.params.mid) || 0).map((m) => String(messageHtml(req.c, m, req.c.user.id))).join(''));
  });
  app.post('/chat/:id', needUser, (req, reply) => {
    const v = own(req), me = req.c.user; if (!v) return app.jb.missing(req, reply);
    if (!limit(`msg:${me.id}`, 40, 60)) return app.jb.tooFast(req, reply);
    const body = cleanText(req.body?.body, 2000), other = v.buyer_id === me.id ? v.seller_id : v.buyer_id;
    if (isBlocked(me.id, other)) return app.jb.fail(req, reply, 403, req.c.L('এই আলাপে আর মেসেজ পাঠানো যাবে না', 'Messages are closed in this conversation'), '');
    if (body) send(v, me, { body });
    return app.jb.wantsJson(req) ? { ok: !!body } : reply.redirect(`/chat/${v.id}`, 303);
  });
  app.post('/ad/:id/offer', needUser, (req, reply) => {
    const { c } = req, l = buyable(req, reply, req.params.id); if (!l) return reply;
    if (!limit(`msg:${c.user.id}`, 40, 60)) return app.jb.tooFast(req, reply);
    const amount = parseNumber(req.body?.amount);
    if (!amount || Number.isNaN(amount) || amount > 1e11) return app.jb.fail(req, reply, 422, c.L('দাম শুধু সংখ্যায় লিখুন', 'Write the price in numbers'), `${l.title}, ${priceText(c, l)}`);
    if (isBlocked(c.user.id, l.user_id)) return app.jb.fail(req, reply, 403, c.L('এই বিক্রেতাকে মেসেজ পাঠানো যাবে না', 'You cannot message this seller'), '');
    const v = open(l, c.user); send(v, c.user, { kind: 'offer', amount: Math.round(amount) }); return reply.redirect(`/chat/${v.id}`, 303);
  });
}
