'use strict';
// Counts unique visitors. A visitor is one network address: it is kept only as a keyed hash, never as the address itself.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MAX = 500000; // a ceiling so the file cannot grow without end
const BOTS = /bot\b|bot\/|crawl|spider|slurp|preview|monitor|uptime|curl|wget|python-requests/i;

// The first X-Forwarded-For entry is the visitor, also when Railway routes through a CDN (the later ones are its servers).
// It is only used for counting, never to allow or limit anything.
function address(req) {
  const first = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  let ip = (first || req.socket.remoteAddress || '').replace(/^::ffff:/i, '').toLowerCase();
  if (ip.includes(':')) {
    // Phones and laptops change the end of an IPv6 address often, so only the network half counts.
    const [head, tail] = ip.split('::');
    const a = head ? head.split(':') : [], b = tail ? tail.split(':') : [];
    const full = tail === undefined ? a : a.concat(Array(Math.max(0, 8 - a.length - b.length)).fill('0'), b);
    ip = full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':');
  }
  return ip;
}

function counter(dir) {
  const file = path.join(dir, 'visitors.txt'), keyFile = path.join(dir, 'visitors.key');
  let key;
  try { key = fs.readFileSync(keyFile); } catch (e) { key = crypto.randomBytes(32); fs.writeFileSync(keyFile, key, { mode: 0o600 }); }
  let seen;
  try { seen = new Set(fs.readFileSync(file, 'utf8').split('\n').filter((l) => /^[a-f0-9]{24}$/.test(l))); } catch (e) { seen = new Set(); }
  return {
    // Counts this request's visitor if they are new, and returns the total.
    visit(req) {
      const ip = address(req);
      if (ip && !BOTS.test(String(req.headers['user-agent'] || '')) && seen.size < MAX) {
        const id = crypto.createHmac('sha256', key).update(ip).digest('hex').slice(0, 24);
        if (!seen.has(id)) {
          seen.add(id);
          try { fs.appendFileSync(file, '\n' + id); } catch (e) { console.log('visitors: could not save: ' + e.message); }
        }
      }
      return seen.size;
    },
  };
}

module.exports = { counter, address };
