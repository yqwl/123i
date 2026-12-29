// YouTube - idj1 plugin (ported 1:1 from the builtin py spider youtube)
// Data source is the YouTube Innertube API (youtubei/v1) with the same
// five clients, keys and user agents as the py spider. Categories mirror
// the py CLASSES table exactly (21 entries, nothing dropped; the three
// login classes of the py only appear when a cookie is configured, which
// the plugin does not have, matching the py no-cookie behaviour). List
// parsing (harvest / item extraction / title cleaning / compilation
// dedup / season grouping / continuation paging), the filter-to-query
// mapping, the 91-entry live table, detail (player + oembed fallback +
// related line) and play (VISIONOS HLS variant picking, DASH line,
// multi-client fallback order) all follow the py spider. Play
// pre-resolves an HLS master playlist to a variant playlist.

const API = "https://www.youtube.com/youtubei/v1/";
const KEY_WEB = "AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8";
const KEY_AND = "AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w";
const UA_WEB = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const UA_VIS = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15";
const UA_VR = "com.google.android.apps.youtube.vr.oculus/1.65.10 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip";
const UA_AND = "com.google.android.youtube/20.10.80 (Linux; U; Android 13; Pixel 7) gzip";
const UA_IOS = "com.google.ios.youtube/21.26.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)";
const TIMEOUT = 12000;

const CLIENT_WEB = {clientName: "WEB", clientVersion: "2.20241127.01.00", userAgent: UA_WEB};
const CLIENT_VIS = {clientName: "VISIONOS", clientVersion: "1.02", deviceMake: "Apple", deviceModel: "Apple Vision Pro", userAgent: UA_VIS, osName: "visionOS", osVersion: "2.0"};
const CLIENT_VR = {clientName: "ANDROID_VR", clientVersion: "1.65.10", deviceMake: "Oculus", deviceModel: "Quest 3", androidSdkVersion: 32, userAgent: UA_VR, osName: "Android", osVersion: "12L"};
const CLIENT_AND = {clientName: "ANDROID", clientVersion: "20.10.80", androidSdkVersion: 30, userAgent: UA_AND, osName: "Android", osVersion: "13"};
const CLIENT_IOS = {clientName: "IOS", clientVersion: "21.26.4", deviceMake: "Apple", deviceModel: "iPhone16,2", userAgent: UA_IOS, osName: "iPhone", osVersion: "18_3_2"};
const CLIENT_NUM = {WEB: 1, VISIONOS: 101, ANDROID_VR: 28, ANDROID: 3, IOS: 5};
const CLIENT_KEY = {WEB: KEY_WEB, VISIONOS: KEY_WEB, ANDROID_VR: KEY_AND, ANDROID: KEY_AND, IOS: KEY_WEB};
const CLIENT_OBJ = {WEB: CLIENT_WEB, VISIONOS: CLIENT_VIS, ANDROID_VR: CLIENT_VR, ANDROID: CLIENT_AND, IOS: CLIENT_IOS};
const CLIENT_UA = {WEB: UA_WEB, VISIONOS: UA_VIS, ANDROID_VR: UA_VR, ANDROID: UA_AND, IOS: UA_IOS};

const SHORTS_SP = "EgIYAQ%3D%3D";

const CLASSES = [
 {
  "type_id": "preset:动漫",
  "type_name": "动漫"
 },
 {
  "type_id": "preset:短剧",
  "type_name": "短剧"
 },
 {
  "type_id": "preset:电视剧",
  "type_name": "电视剧"
 },
 {
  "type_id": "preset:电影",
  "type_name": "电影"
 },
 {
  "type_id": "preset:战争片",
  "type_name": "战争片"
 },
 {
  "type_id": "preset:沙雕动漫",
  "type_name": "沙雕动漫"
 },
 {
  "type_id": "preset:新闻",
  "type_name": "新闻"
 },
 {
  "type_id": "home",
  "type_name": "首页"
 },
 {
  "type_id": "shorts",
  "type_name": "Shorts"
 },
 {
  "type_id": "channel:UC-9-kyTW8ZkZNDHQJ6FgpwQ",
  "type_name": "音乐"
 },
 {
  "type_id": "channel:UC4R8DWoMoI7CAwX8_LjQHig",
  "type_name": "直播"
 },
 {
  "type_id": "preset:学习",
  "type_name": "学习"
 },
 {
  "type_id": "preset:纪录片",
  "type_name": "纪录片"
 },
 {
  "type_id": "preset:综艺",
  "type_name": "综艺"
 },
 {
  "type_id": "preset:体育",
  "type_name": "体育"
 },
 {
  "type_id": "preset:科技",
  "type_name": "科技"
 },
 {
  "type_id": "preset:时尚",
  "type_name": "时尚"
 },
 {
  "type_id": "preset:科普",
  "type_name": "科普"
 },
 {
  "type_id": "preset:新闻直播",
  "type_name": "新闻直播"
 },
 {
  "type_id": "preset:4K",
  "type_name": "4K"
 },
 {
  "type_id": "live",
  "type_name": "直播台"
 }
];
const LIVE_LIST = [["三立iNEWS", "pF507BLtbqU"], ["寰宇新聞台", "Y8eZYHy8BDc"], ["東森財經新聞", "1I2iq41Akmo"], ["momo購物一台", "xbNWkUyxQGM"], ["運通財經台", "Bawiw2XtjZ0"], ["信大電視台", "UJeImkJpaLM"], ["DW News", "LuKwFajn37U"], ["中視新聞", "TCnaIE_SAtM"], ["Malaimurasu Tv 24X7", "QWU7yVtUiX8"], ["Asianet News", "x1bfKawndzs"], ["華視戲劇頻道", "qH2dIrK1ILw"], ["中天亞洲台", "0Kdwr_zYLMY"], ["Al Jazeera Arabic", "N8xxOD0nT1Y"], ["JapaNews24", "prIN240QQyA"], ["民視新聞", "ylYJSBUgaMA"], ["東森購物台CH60", "47AwcDrtf3M"], ["東森購物台CH46", "utfhE3fvTOg"], ["LIVE NOW", "vNVp6bxkL1c"], ["Haberturk TV", "s4KIyYkwiM0"], ["鳳凰衛視資訊台", "Ry--eMIjYLQ"], ["新唐人LIVE", "Bhp_V7H5QoY"], ["ABC News", "Ykd1rMAf6XI"], ["台視新聞台", "Os3t0rgvkD8"], ["華視綜藝頻道", "0ePhPlTJbGo"], ["Astro AWANI", "G9ndx4uuX0Q"], ["中天電視", "vr3XyVCR4T0"], ["Tokyo Walk", "r684Q3JIoyg"], ["大愛一臺HD", "pM-1ytfQhos"], ["TVBS NEWS 24小時直播", "m_dhMSvUCIc"], ["三立新聞台", "yeYC0mbSIOo"], ["GB News", "am5YmBbWhkU"], ["中視經典綜藝", "ADDSmXoPDY8"], ["Sky News", "umLWFz4izTM"], ["India Today", "EATzYAm8pmA"], ["Euronews English", "pykpO5kQJ98"], ["FRANCE 24 English", "HvZt-nh9sGg"], ["NBC News", "8XMyQlUX8Ks"], ["News18 India", "tFMDyJyfwp0"], ["MIT台灣誌", "HKgwBLXa1Fw"], ["公視 網路直播頻道", "C6gYqSHLRw4"], ["MediaoneTV Live", "dkZStjndbRI"], ["TBS NEWS", "2vcpaaZzhu4"], ["NewsTamil24x7", "3aKRJvSdndE"], ["東森購物台CH47", "vZHktiRowRg"], ["中天2台", "bGGupuZURw8"], ["Malayalam News", "1wECsnGZcfc"], ["Arirang TV", "hvVlyZ5GiE8"], ["CNA LIVE", "-PWMxjBgr0k"], ["HTB北海道ニュース", "tvgbZZYS4Nk"], ["美好購物1台", "rc8px6ti8fc"], ["國會頻道１", "bR5UF8qNktI"], ["123 GO! Live", "14--w5KCSJ8"], ["Al Jazeera English", "gCNeDWCI0vo"], ["Muse木棉花-闔家歡", "Lh6xiMlkRrg"], ["KBS News", "sa8wOevBC58"], ["ABCテレビニュース", "LJtlWB1LXjU"], ["YOYO TV", "zIwNP6n9-X0"], ["Talking Tom", "cIgdDR3mAwQ"], ["TalkingFriendsTVMini", "Cyvom43CXbM"], ["Dave and Ava", "S2m_aD2pyCs"], ["Tayo the Little Bus", "u5VJVZzTmkU"], ["Disney Junio", "GpGd8QP3UFQ"], ["鏡新聞", "JVXNKkMPntA"], ["大陸尋奇", "ta7uI13rb_E"], ["CRUX", "be5NrSGM7SM"], ["豬哥會社", "v8MUGB4vst8"], ["TIMES NOW", "EOwAA1FOmIE"], ["GTV DRAMA 八大劇樂部", "grbBHMktntk"], ["民視戲劇館", "eP5gJqD8vB8"], ["Lofi Girl", "0sfDth4lMLc"], ["TaiwanPlus", "tdA4T2LEMg4"], ["earthTV", "5p_KGD4fJZs"], ["SBS Running Man", "d8OvbUAxaec"], ["飢餓遊戲", "6TsaEYaKueE"], ["TVBS NEWS", "k-jTRsBBRp0"], ["Entertainment - Mediacorp", "tyyYtckP6tM"], ["寰宇新聞財經台", "yAUQQ0DhPxI"], ["LiveNOW from FOX", "d-s6VAEAkls"], ["東森購物台CH34", "J3t9N0vciPI"], ["InquizeX", "mTEqaZj2aho"], ["8world", "qZsyZ03n340"], ["倪珍24小時播新聞", "NgqAue7oOtw"], ["TV5 News", "NdmSb1MnSR0"], ["公視新聞網", "hg4nYb3jE9A"], ["華視新聞", "wM0g8EoUZ_E"], ["華視公眾安全資訊觀測站", "KMMHw8rllic"], ["東森新聞 51 頻道 24 小時直播", "V1p33hqPrUk"], ["東森綜合2台頻道 24 小時直播", "cimbpAZUjzw"], ["佛光山人間衛視", "xuwehmY60eo"], ["Best of MLB", "sSAk4hyqnUQ"], ["NHK", "IimtbuqYIE8"]];

const VID_RE = /^[\w-]{11}$/;
const DUR_RE = /^\d{1,2}:\d{2}(:\d{2})?$/;
const VIDEO_KINDS = ["videoRenderer", "gridVideoRenderer", "compactVideoRenderer", "videoCardRenderer", "reelItemRenderer", "tileRenderer", "gridMovieRenderer", "lockupViewModel"];
const SHORTS_KINDS = ["shortsLockupViewModel", "reelItemRenderer"];

const HL = "zh-CN";
const GL = "US";

let visitorData = "";
let visitorAt = 0;
let visitorPromise = null;
// v1.0.4 speed: only player calls truly need visitorData up front.
// browse/search/next fire immediately and harvest visitorData from
// their responseContext; a player call that arrives while one of
// those is in flight waits for the harvest instead of firing its
// own warmup request.
let inflightTube = 0;
let vdWaiters = [];
function noteVisitor(vd) {
    if (!vd) return;
    visitorData = vd;
    try { if (host.storage) host.storage.set("yt-visitor-v101", JSON.stringify({vd: vd, at: Date.now()})); } catch (error) {}
    const waiters = vdWaiters;
    vdWaiters = [];
    for (const resolve of waiters) resolve(vd);
}
function waitVisitor(ms) {
    if (visitorData) return Promise.resolve(visitorData);
    return new Promise(resolve => {
        vdWaiters.push(resolve);
        if (typeof setTimeout === "function") {
            setTimeout(() => resolve(visitorData), ms);
        }
    });
}
const streams = {};

function str(value) {
    if (value == null) return "";
    return String(value);
}

function normPg(pg) {
    const n = parseInt(pg, 10);
    return isFinite(n) && n >= 1 ? n : 1;
}

function txt(node) {
    if (typeof node === "string") return node;
    if (!node || typeof node !== "object") return "";
    if (node.simpleText) return node.simpleText;
    if (node.content) return node.content;
    if (Array.isArray(node.runs)) return node.runs.map(r => (r && typeof r === "object" ? str(r.text) : "")).join("");
    return "";
}

function walk(node, cb) {
    if (Array.isArray(node)) {
        for (const item of node) walk(item, cb);
    } else if (node && typeof node === "object") {
        cb(node);
        for (const v of Object.values(node)) walk(v, cb);
    }
}

async function ensureVisitor(force) {
    if (visitorData && !force) return visitorData;
    if (visitorPromise && !force) return visitorPromise;
    visitorPromise = ensureVisitorInner(force);
    try { return await visitorPromise; } finally { visitorPromise = null; }
}

async function ensureVisitorInner(force) {
    if (visitorData && !force) return visitorData;
    if (!force) {
        try {
            const saved = host.storage && host.storage.get("yt-visitor-v101");
            if (saved) {
                const obj = JSON.parse(String(saved));
                // v1.0.3: saved visitorData expires after 12h. A stale value
                // from another node/day can be bot-flagged and make
                // VISIONOS player return LOGIN_REQUIRED (seen on
                // AZ65Z7RmmHQ). Old plain-string values count as stale.
                if (obj && obj.vd && Date.now() - (obj.at || 0) < 12 * 3600 * 1000) {
                    visitorData = String(obj.vd); return visitorData;
                }
            }
        } catch (error) {}
    }
    if (!force && inflightTube > 0) {
        // A browse/search/next is already in flight and will harvest
        // visitorData from its response; wait for that instead of
        // firing a separate warmup.
        const harvested = await waitVisitor(1500);
        if (harvested) return harvested;
        if (visitorData) return visitorData;
    }
    const now = Date.now();
    if (!force && now - visitorAt < 60000) return visitorData;
    visitorAt = now;
    // Lightweight warmup: without visitorData, VISIONOS/ANDROID_VR
    // player calls return LOGIN_REQUIRED (bot check) on many IPs;
    // with it they return OK + HLS. v1.0.4: the guide endpoint
    // carries visitorData in responseContext at ~14KB / ~0.2-0.6s,
    // vs the old search warmup at ~550KB / ~0.8-1.3s. Fall back to
    // the search warmup if guide ever stops returning it.
    const client = Object.assign({}, CLIENT_WEB, {hl: HL, gl: GL});
    const headers = {"Content-Type": "application/json", "User-Agent": UA_WEB,
                   "X-YouTube-Client-Name": "1", "X-YouTube-Client-Version": CLIENT_WEB.clientVersion};
    for (const attempt of [["guide", {context: {client: client}}],
                           ["search", {context: {client: client}, query: "youtube"}]]) {
        try {
            const resp = await host.http.post(API + attempt[0] + "?key=" + KEY_WEB + "&prettyPrint=false",
                JSON.stringify(attempt[1]), {headers: headers, timeout: TIMEOUT});
            const data = JSON.parse(resp.body || "{}");
            const vd = data && data.responseContext && data.responseContext.visitorData;
            if (vd) { noteVisitor(vd); break; }
        } catch (error) {
            host.log("youtube visitor warmup failed", attempt[0], String(error && error.message));
        }
    }
    return visitorData;
}

async function innertube(path, clientName, extra, opts) {
    opts = opts || {};
    const tries = opts.tries || 2;
    const baseClient = CLIENT_OBJ[clientName];
    const client = Object.assign({}, baseClient);
    // v1.0.4: only player calls block on visitorData. List/search/
    // related calls go out immediately (they work without it) and
    // harvest a fresh value from the response for later player calls,
    // which also warms visitorData during home/category browsing.
    if (opts.needVisitor) await ensureVisitor();
    else if (!visitorData) {
        try {
            const saved = host.storage && host.storage.get("yt-visitor-v101");
            if (saved) {
                const obj = JSON.parse(String(saved));
                if (obj && obj.vd && Date.now() - (obj.at || 0) < 12 * 3600 * 1000) visitorData = String(obj.vd);
            }
        } catch (error) {}
    }
    if (visitorData) client.visitorData = visitorData;
    client.hl = HL;
    client.gl = opts.gl || GL;
    const body = {context: {client: client}};
    if (extra) Object.assign(body, extra);
    const url = API + path + "?key=" + CLIENT_KEY[clientName] + "&prettyPrint=false";
    const headers = {
        "Content-Type": "application/json",
        "User-Agent": baseClient.userAgent || UA_WEB,
        "X-YouTube-Client-Name": String(CLIENT_NUM[clientName]),
        "X-YouTube-Client-Version": baseClient.clientVersion || "",
    };
    let lastError = null;
    inflightTube++;
    try {
        for (let attempt = 0; attempt < tries; attempt++) {
            try {
                const resp = await host.http.post(url, JSON.stringify(body), {headers: headers, timeout: opts.timeout || TIMEOUT});
                if (resp.status >= 400) throw new Error("HTTP " + resp.status);
                const data = JSON.parse(resp.body || "{}");
                if (data && data.responseContext && data.responseContext.visitorData) {
                    noteVisitor(data.responseContext.visitorData);
                }
                return data;
            } catch (error) {
                lastError = error;
            }
        }
    } finally {
        inflightTube--;
    }
    throw lastError || new Error("innertube failed");
}

async function playerOf(vid, clientName) {
    return innertube("player", clientName, {
        videoId: vid,
        playbackContext: {contentPlaybackContext: {signatureTimestamp: 20073}},
    }, {tries: 1, needVisitor: true});
}

function usablePlay(r, clientName) {
    const sd = (r && r.streamingData) || {};
    if (sd.hlsManifestUrl) return {url: sd.hlsManifestUrl, kind: "hls", headers: {"User-Agent": CLIENT_UA[clientName]}};
    const fmts = (sd.formats || []).filter(f => f && f.url);
    fmts.sort((a, b) => {
        const rank = f => (f.itag === 22 ? 0 : f.itag === 18 ? 1 : 2);
        return rank(a) - rank(b);
    });
    if (fmts.length) return {url: fmts[0].url, kind: "mp4", headers: {"User-Agent": CLIENT_UA[clientName]}};
    if (sd.dashManifestUrl) return {url: sd.dashManifestUrl, kind: "dash", headers: {"User-Agent": CLIENT_UA[clientName]}};
    return null;
}

function thumb(sources) {
    let best = "";
    let bw = -1;
    for (const t of sources || []) {
        if (t && typeof t === "object" && t.url) {
            const w = t.width || 0;
            if (w >= bw) { best = t.url; bw = w; }
        }
    }
    return best;
}

function subtreeVid(sub) {
    let found = "";
    walk(sub, n => {
        if (found) return;
        const we = n.watchEndpoint;
        if (we && typeof we === "object" && VID_RE.test(str(we.videoId))) { found = we.videoId; return; }
        for (const k of ["videoId", "contentId"]) {
            const v = n[k];
            if (typeof v === "string" && VID_RE.test(v)) { found = v; return; }
        }
    });
    return found;
}

const PREFIXES = [
"最新爽文修仙动漫来袭", "全新爽文动漫来袭", "最新爽文动漫来袭",
"超好看的爽文动漫来咯", "熬夜必看的暴爽动漫", "新动漫来袭",
"全新动漫来袭", "最新动漫", "新武侠动漫", "新番上线",
"最新漫剧", "漫剧合集", "MULTISUB", "FULL",
];
const MARKETING_BRACKET = ["最新", "全新", "新番", "爆款", "精选", "最火", "热门", "推荐", "FULL", "MULTISUB"];
const LEAD_EMOJI = "🔥💥📢🚩▶📣⚔️🎬✨❤️💖 ";

function lstripChars(s, chars) {
let i = 0;
const set = new Set(Array.from(chars));
const arr = Array.from(s);
while (i < arr.length && set.has(arr[i])) i++;
return arr.slice(i).join("");
}

function stripPrefix(title) {
for (let round = 0; round < 6; round++) {
const old = title;
title = title.trim();
title = lstripChars(title, LEAD_EMOJI);
if (title.startsWith("\u3010")) {
const end = title.indexOf("\u3011");
if (end > 0) {
const inner = title.slice(1, end);
if (MARKETING_BRACKET.some(k => inner.indexOf(k) >= 0) || /^[\x00-\x7F]*$/.test(inner)) {
title = title.slice(end + 1).trim();
continue;
}
}
}
if (title.startsWith("[")) {
const end = title.indexOf("]");
if (end > 0) {
const inner = title.slice(1, end);
if (MARKETING_BRACKET.some(k => inner.indexOf(k) >= 0) || /^[\x00-\x7F]*$/.test(inner)) {
title = title.slice(end + 1).trim();
continue;
}
}
}
let matched = false;
for (const ph of PREFIXES) {
if (title.startsWith(ph)) {
title = title.slice(ph.length).trim();
matched = true;
break;
}
}
if (!matched) {
const m = /^(.{1,12}?(?:来袭|來襲))/.exec(title);
if (m && title.length > m[1].length + 10) {
title = title.slice(m[1].length).trim();
matched = true;
}
}
title = lstripChars(title, "！!：:、,，.。 ");
if (title === old &&!matched) break;
}
return title;
}

function cleanTitle(title) {
if (!title) return title;
title = title.trim();
if (title.indexOf("《") >= 0) {
let rest = title.slice(title.indexOf("《"));
rest = rest.split("#")[0].trim();
for (const sep of [" | ", "｜"]) {
if (rest.indexOf(sep) >= 0) {
const head = rest.split(sep)[0].trim();
if (head.indexOf("》") >= 0) { rest = head; break;}
}
}
return rest.length >= 4? rest: title;
}
title = stripPrefix(title);
if (title.indexOf("#") >= 0) {
const head = title.split("#")[0].trim();
if (head) title = head;
}
return title.length >= 4? title: title;
}

function itemFrom(kind, sub) {
let vid = "";
let title = "";
let pic = "";
let remarks = "";
if (kind === "lockupViewModel") {
if (sub.contentType!= null && sub.contentType!== "LOCKUP_CONTENT_TYPE_VIDEO") return null;
vid = sub.contentId || "";
if (typeof vid!== "string" ||!VID_RE.test(vid)) return null;
const meta = (sub.metadata && sub.metadata.lockupMetadataViewModel) || {};
title = txt(meta.title || {});
const img = sub.contentImage || {};
let pics = [];
const tv = img.thumbnailViewModel || {};
if (tv && Object.keys(tv).length) pics = ((tv.image || {}).sources) || [];
if (!pics.length) {
const pv = (img.collectionThumbnailViewModel || {}).primaryThumbnail || {};
pics = (((pv.thumbnailViewModel || {}).image || {}).sources) || [];
}
pic = thumb(pics);
walk(img, n => {
if (remarks) return;
const t = txt(n.text);
if (t && DUR_RE.test(t.trim())) remarks = t.trim();
});
if (!remarks) {
const parts = [];
for (const row of meta.metadataRows || []) {
for (const p of row.metadataParts || []) parts.push(txt(p.text || {}));
}
remarks = parts.filter(x => x).join(" · ").slice(0, 40);
}
} else if (kind === "shortsLockupViewModel") {
vid = subtreeVid(sub);
if (!vid) return null;
title = sub.accessibilityText || "";
title = title.replace(/\s*[-–]\s*(play Short|播放 Short).*$/, "").trim();
if (!title) title = txt(sub.title || {});
pic = thumb(((sub.thumbnail || {}).sources) || []);
remarks = "Shorts";
} else {
vid = sub.videoId || subtreeVid(sub);
if (typeof vid!== "string" ||!VID_RE.test(vid)) return null;
title = txt(sub.title || {}) || txt(sub.headline || {});
pic = thumb(((sub.thumbnail || {}).thumbnails) || []);
const lt = txt(sub.lengthText || {});
if (lt) remarks = lt;
const badges = JSON.stringify(sub.badges || []);
const owner = txt(sub.ownerText || {}) || txt(sub.shortBylineText || {}) || txt(sub.longBylineText || {});
const vc = txt(sub.viewCountText || {}) || txt(sub.shortViewCountText || {});
sub.__owner = owner;
sub.__meta = [vc, txt(sub.publishedTimeText || {})].filter(x => x).join(" \u00b7 ");
if (badges.indexOf("LIVE") >= 0 || badges.indexOf("直播") >= 0 || vc.indexOf("正在观看") >= 0) {
remarks = "直播";
} else if (!remarks && (vc || owner)) {
remarks = [owner, vc].filter(x => x).join(" · ").slice(0, 40);
}
}
if (!vid ||!title) return null;
// v1.0.5 cover: app cards are portrait; a 16:9 thumb fit into them
// leaves big black bars top/bottom (user screenshot). hqdefault
// is 480x360 (4:3 letterboxed) and fills ~56% of a 3:4 card's
// height vs ~42% for 16:9, at 15-32KB vs sddefault's 47-92KB
// for the same ratio (availability identical: 85/91 live ids).
// Shorts use frame0.jpg: always 200 and vertical (268x480) for
// true Shorts, while oardefault 404s on ~25% of shorts-search
// results. sqp crop params cannot be forged (unsigned sqp is
// ignored by ytimg, verified); coverAspect is a Xiaoguo field,
// absent from the iDuanju APK, so ratio must come from the image.
if (kind !== "shortsLockupViewModel" && remarks !== "Shorts") {
pic = "https://i.ytimg.com/vi/" + vid + "/hqdefault.jpg";
} else if (!pic || pic.indexOf("frame0") < 0) {
pic = "https://i.ytimg.com/vi/" + vid + "/frame0.jpg";
}
const item = {id: vid, title: cleanTitle(title.trim()), cover: pic};
if (remarks) item.remarks = remarks;
if (sub.__owner) item.author = sub.__owner;
if (sub.__meta) item.desc = sub.__meta;
return item;
}

function harvest(data, kinds) {
kinds = kinds || VIDEO_KINDS;
const out = [];
const seen = new Set();
function rec(node) {
if (Array.isArray(node)) {
for (const item of node) rec(item);
} else if (node && typeof node === "object") {
for (const k of kinds) {
if (node[k] && typeof node[k] === "object") {
const item = itemFrom(k, node[k]);
if (item &&!seen.has(item.id)) {
seen.add(item.id);
out.push(item);
}
}
}
for (const v of Object.values(node)) rec(v);
}
}
rec(data);
return out;
}

function continuationOf(data) {
const tokens = [];
walk(data, n => {
const cir = n.continuationItemRenderer;
if (cir && typeof cir === "object") {
const tok = (((cir.continuationEndpoint || {}).continuationCommand) || {}).token;
if (tok) tokens.push(tok);
}
});
if (tokens.length) return tokens[tokens.length - 1];
const tokens2 = [];
walk(data, n => {
const cc = n.continuationCommand;
if (cc && typeof cc === "object" && cc.token) tokens2.push(cc.token);
});
if (tokens2.length) return tokens2[tokens2.length - 1];
// v1.0.5: VISIONOS search/browse paginate via nextContinuationData
// instead of continuationCommand.
let legacy = "";
walk(data, n => {
const ncd = n.nextContinuationData;
if (ncd && typeof ncd === "object" && ncd.continuation) legacy = ncd.continuation;
});
return legacy;
}

function compRange(title) {
let m = /EP\s*0*(\d+)\s*[-~～]\s*(?:EP\s*)?0*(\d+)/i.exec(title);
if (m) {
const a = parseInt(m[1], 10), b = parseInt(m[2], 10);
return a <= b? [a, b, m.index]: null;
}
m = /(\d+)\s*[-~～至到]\s*(\d+)\s*[集话話期部]/.exec(title);
if (m) {
const a = parseInt(m[1], 10), b = parseInt(m[2], 10);
return a <= b? [a, b, m.index]: null;
}
m = /第\s*(\d+)\s*[-~～至到]\s*第?\s*(\d+)\s*集/.exec(title);
if (m) {
const a = parseInt(m[1], 10), b = parseInt(m[2], 10);
return a <= b? [a, b, m.index]: null;
}
m = /(\d+)\s*[-~～至到]\s*(?:完结|大结局|最后|最新|持续更新|更新中)/.exec(title);
if (m) return [parseInt(m[1], 10), 999999, m.index];
if (title.indexOf("全集") >= 0) return [1, 999999, -1];
return null;
}

function compEpisode(title) {
let m = /第\s*(\d+)\s*[集话話]/.exec(title);
if (m) return [parseInt(m[1], 10), m.index];
m = /EP\s*0*(\d+)\b/i.exec(title);
if (m) return [parseInt(m[1], 10), m.index];
m = /(\d+)\s*集/.exec(title);
if (m) return [parseInt(m[1], 10), m.index];
return null;
}

function stripCharEnds(s, ch) {
while (s.startsWith(ch)) s = s.slice(ch.length);
while (s.endsWith(ch)) s = s.slice(0, s.length - ch.length);
return s;
}

function compBase(title, cut) {
let season = "";
const sm = /(第[一二三四五六七八九十\d]+季|Season\s*\d+|S\d+)/i.exec(title);
if (sm) season = sm[1];
const mm = /《([^》]{2,40})》/.exec(title);
if (mm) return stripCharEnds(mm[1].trim() + "|" + season, "|");
if (cut!= null && cut >= 0) {
let cand = title.slice(0, cut);
cand = cand.replace(/\u3010[^\u3011]*\u3011|\[[^\]]*\]|#\S+/g, "");
cand = cand.replace(/[^\p{L}\p{N}_]+/gu, "");
if (cand.length >= 2 && cand.length <= 30) return stripCharEnds(cand + "|" + season, "|");
}
const norm = title.replace(/[^\p{L}\p{N}_]+/gu, "").toLowerCase();
return norm? norm: null;
}

function cnNum(s) {
if (!s) return 0;
if (/^\d+$/.test(s)) return parseInt(s, 10);
const map = {"一": 1, "二": 2, "三": 3, "四": 4, "五": 5, "六": 6, "七": 7, "八": 8, "九": 9};
if (s.indexOf("十") >= 0) {
const parts = s.split("十");
const left = parts[0], right = parts.slice(1).join("十");
const lv = left? (map[left] || 1): 1;
const rv = right? (map[right] || 0): 0;
return lv * 10 + rv;
}
return map[s] || 0;
}

function seasonNum(title) {
let m = /第\s*([一二三四五六七八九十\d]+)\s*季/.exec(title);
if (m) return cnNum(m[1]);
m = /Season\s*(\d+)/i.exec(title);
if (m) return parseInt(m[1], 10);
m = /\bS(\d+)\b/.exec(title);
if (m) return parseInt(m[1], 10);
return 0;
}

function stripBingeWords(title) {
let t = title;
for (let i = 0; i < 3; i++) {
const old = t;
t = t.replace(/^(一口气看完|一口氣看完|一口气|一口氣)/, "");
t = t.replace(/(一口气看完|一口氣看完|全集|合集)$/, "");
t = t.trim();
if (t === old) break;
}
return t;
}

function seriesBase(title) {
const mm = /《([^》]{2,40})》/.exec(title);
if (mm) return mm[1].trim();
const norm = stripBingeWords(title);
const cr = compRange(norm);
let cand = "";
if (cr && cr[2] >= 0) {
cand = norm.slice(0, cr[2]);
} else {
const ep = compEpisode(norm);
cand = ep? norm.slice(0, ep[1]): "";
}
if (cand) {
cand = cand.replace(/\u3010[^\u3011]*\u3011|\[[^\]]*\]|#\S+/g, "");
cand = cand.replace(/第\s*[一二三四五六七八九十\d]+\s*季|Season\s*\d+|\bS\d+\b/gi, "");
cand = cand.replace(/[^\p{L}\p{N}_]+/gu, "");
if (cand.length >= 2 && cand.length <= 30) return cand;
}
return null;
}

function isBinge(title) {
return title.indexOf("一口气") >= 0 || title.indexOf("一口氣") >= 0 || title.indexOf("全集") >= 0 || title.indexOf("合集") >= 0;
}

function groupBySeason(items) {
const groups = {};
const order = [];
const resolved = items.map((it, idx) => [idx, it, seriesBase(it.title || "")]);
const known = [];
for (const entry of resolved) {
if (entry[2] && known.indexOf(entry[2]) < 0) known.push(entry[2]);
}
const knownSorted = known.slice().sort((a, b) => b.length - a.length);
for (const entry of resolved) {
const idx = entry[0], it = entry[1];
let series = entry[2];
const title = it.title || "";
if (!series) {
const norm = stripBingeWords(title);
let found = "";
for (const cand of knownSorted) {
if (norm.indexOf(cand) >= 0 && norm.indexOf(cand) <= 10) { found = cand; break;}
}
series = found? found: "##unique##" + it.id;
}
if (!(series in groups)) { groups[series] = []; order.push(series);}
const cr = compRange(title);
let start = 0, end = 0;
if (cr) { start = cr[0]; end = cr[1];}
else {
const ep = compEpisode(title);
if (ep) { start = ep[0]; end = ep[0];}
}
groups[series].push([seasonNum(title), start, end, idx, it]);
}
const out = [];
for (const series of order) {
const grp = groups[series];
const binge = grp.filter(x => isBinge(x[4].title || "")).sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (b[2] - a[2]) || (a[3] - b[3]));
const rest = grp.filter(x =>!isBinge(x[4].title || ""));
const eps = rest.filter(x => x[1] > 0).sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[3] - b[3]));
const others = rest.filter(x => x[1] === 0);
for (const x of binge.concat(eps, others)) out.push(x[4]);
}
return out;
}

function dedupCompilations(items, st, keepLonePartial, keepAllComps) {
if (keepLonePartial == null) keepLonePartial = true;
if (keepAllComps == null) keepAllComps = false;
const comp = st.comp;
const ranges = comp.ranges, singles = comp.singles, titles = comp.titles;
const groups = {};
const info = {};
for (const it of items) {
const title = it.title || "";
const cr = compRange(title);
let base, kind, val;
if (cr) {
base = compBase(title, cr[2]);
kind = "comp"; val = [cr[0], cr[1]];
} else {
const ep = compEpisode(title);
if (ep) {
base = compBase(title, ep[1]);
kind = "single"; val = ep[0];
} else {
base = compBase(title, null);
kind = "other"; val = null;
}
}
if (!base) { info[it.id] = ["keep", null, null]; continue;}
if (!(base in groups)) groups[base] = [];
groups[base].push(it);
info[it.id] = [kind, val, base];
}
const keepIds = new Set();
for (const base of Object.keys(groups)) {
const grp = groups[base];
const comps = [];
for (const it of grp) {
const inf = info[it.id];
if (inf[0] === "comp") comps.push([inf[1][0], -inf[1][1], it]);
}
comps.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
if (keepAllComps) {
for (const c of comps) keepIds.add(c[2].id);
const ends = comps.map(c => -c[1]);
ranges[base] = Math.max.apply(null, ends.concat([ranges[base] || 0]));
}
let keptEnd = ranges[base] || 0;
let haveKept = keptEnd > 0;
for (const c of comps) {
const start = c[0], end = -c[1], it = c[2];
if (!haveKept) {
if (start === 1 || keepLonePartial) {
keepIds.add(it.id);
keptEnd = end; haveKept = true;
}
continue;
}
if (start > keptEnd) {
keepIds.add(it.id);
keptEnd = Math.max(keptEnd, end);
}
}
ranges[base] = keptEnd;
if (!(base in singles)) singles[base] = new Set();
const seenEps = singles[base];
for (const it of grp) {
const inf = info[it.id];
if (inf[0] === "single") {
if (!seenEps.has(inf[1])) { seenEps.add(inf[1]); keepIds.add(it.id);}
} else if (inf[0] === "other") {
const norm = (it.title || "").replace(/[^\p{L}\p{N}_]+/gu, "").toLowerCase();
if (norm &&!titles.has(norm)) { titles.add(norm); keepIds.add(it.id);}
else if (!norm) keepIds.add(it.id);
}
}
}
return items.filter(it => info[it.id][0] === "keep" || keepIds.has(it.id));
}

function streamState(key, mode) {
    let st = streams[key];
    if (!st) {
        st = {mode: mode, tokens: {1: null}, seen: new Set(), comp: {ranges: {}, singles: {}, titles: new Set()}};
        streams[key] = st;
    }
    return st;
}

async function fetchPage(key, mode, pg, glOverride) {
    const st = streamState(key, mode);
    mode = st.mode;
    pg = parseInt(pg, 10) || 1;
    if (pg === 1) {
        st.seen = new Set();
        st.comp = {ranges: {}, singles: {}, titles: new Set()};
    }
    if (pg > 1 && !(pg in st.tokens)) {
        // Continuation tokens live in memory; the host may run each call
        // in a fresh JS env, so replay earlier pages to rebuild the token
        // instead of returning an empty page 2+.
        for (let p = 1; p < pg; p++) await fetchPage(key, mode, p, glOverride);
    }
    const token = st.tokens[pg];
    // v1.0.5: tokens[pg] === null means "known: no such page"
    // (channel browse ends at page 1); return empty instead of
    // replaying page 1 (was a wasted 0.8-1.3MB request).
    if (pg > 1 && token == null) return [[], false];
    const kind = mode[0];
    let items = [];
    let data = null;
    if (kind === "live") {
        if (pg !== 1) return [[], false];
        return [LIVE_LIST.map(pair => ({id: pair[1], title: pair[0], cover: "https://i.ytimg.com/vi/" + pair[1] + "/hqdefault.jpg", remarks: "直播"})), false];
    }
    // v1.0.5: list traffic moves from WEB to VISIONOS. Measured
    // 2026-12-27: search 55-400KB vs WEB 300KB-2.3MB, channel
    // browse 630KB vs 1.3MB, same top results; pagination via
    // nextContinuationData (handled in continuationOf). Home used
    // to browse FEwhat_to_watch first, which returns an empty
    // 14KB shell (0 videos, with or without visitorData) and then
    // fell back to search anyway: go straight to search, saving
    // one serial request (~300-600ms) on every cold home.
    if (kind === "home") {
        let extra = {query: "热门"};
        if (token) extra = {continuation: token};
        data = await innertube("search", "VISIONOS", extra, {gl: glOverride || undefined, timeout: 8000});
        items = harvest(data);
    } else if (kind === "browse") {
        let extra = {browseId: mode[1]};
        if (mode.length > 2 && mode[2]) extra.params = mode[2];
        if (token) extra = {continuation: token};
        // Live channel (UC4R8DWoMoI7CAwX8_LjQHig) returns an empty
        // 5KB shell on VISIONOS; go straight to WEB for it.
        const browseClient = mode[1] === "UC4R8DWoMoI7CAwX8_LjQHig" ? "WEB" : "VISIONOS";
        data = await innertube("browse", browseClient, extra, {gl: glOverride || undefined, timeout: 8000});
        items = harvest(data);
        if (!items.length && pg === 1 && browseClient !== "WEB") {
            data = await innertube("browse", "WEB", extra, {gl: glOverride || undefined, timeout: 8000});
            items = harvest(data);
        }
    } else if (kind === "search" || kind === "preset") {
        let extra = {query: mode[1]};
        if (mode.length > 2 && mode[2]) extra.params = mode[2];
        if (token) extra = {continuation: token};
        data = await innertube("search", "VISIONOS", extra, {gl: glOverride || undefined, timeout: 8000});
        items = harvest(data);
    } else if (kind === "shorts") {
        let extra = {query: (mode.length > 1 && mode[1]) ? mode[1] : "热门", params: SHORTS_SP};
        if (token) extra = {continuation: token};
        data = await innertube("search", "VISIONOS", extra, {gl: glOverride || undefined, timeout: 8000});
        items = harvest(data, SHORTS_KINDS);
        if (!items.length) items = harvest(data).filter(it => {
            const m = /^(\d+):(\d{2})$/.exec(it.remarks || "");
            return it.remarks === "Shorts" || (m && parseInt(m[1], 10) * 60 + parseInt(m[2], 10) <= 180);
        });
        for (const it of items) {
            it.cover = "https://i.ytimg.com/vi/" + it.id + "/frame0.jpg";
            if (!it.remarks || /^\d+:\d{2}$/.test(it.remarks)) it.remarks = "Shorts";
        }
    } else {
        return [[], false];
    }
    const nxt = continuationOf(data);
    st.tokens[pg + 1] = nxt || null;
    let fresh = items.filter(it => !st.seen.has(it.id));
    for (const it of fresh) st.seen.add(it.id);
    const subPart = key.indexOf("|sub=") >= 0 ? key.split("|sub=")[1].trim() : "";
    const isSecondary = key.indexOf("|sub=") >= 0 && subPart !== "";
    fresh = dedupCompilations(fresh, st, true, isSecondary);
    if (key.indexOf("一口气看完") >= 0) {
        fresh = fresh.filter(it => (it.title || "").indexOf("一口气") >= 0 || (it.title || "").indexOf("一口氣") >= 0);
    }
    fresh = groupBySeason(fresh);
    return [fresh, !!nxt];
}

// v1.0.5: list pages were the only uncached surface: re-entering
// a category/search cost a full 0.5-0.9s / up to 1.5MB request
// every time. Cache page results (items + hasMore + next-page
// continuation token + seen ids) in storage for 5 minutes, so
// repeat visits are zero-request and deeper paging still works
// in a fresh JS env.
const PAGE_TTL = 5 * 60 * 1000;
async function pageResult(key, mode, pg, glOverride) {
    const cacheKey = "yt-page-v105:" + key + "|" + (glOverride || "") + "|" + pg;
    try {
        const raw = host.storage && host.storage.get(cacheKey);
        if (raw) {
            const obj = JSON.parse(String(raw));
            if (obj && Array.isArray(obj.items) && Date.now() - (obj.at || 0) < PAGE_TTL) {
                const st = streamState(key, mode);
                if (pg === 1) {
                    st.seen = new Set(obj.seen || obj.items.map(it => it.id));
                    st.comp = {ranges: {}, singles: {}, titles: new Set()};
                } else if (obj.seen) {
                    for (const id of obj.seen) st.seen.add(id);
                }
                st.tokens[pg + 1] = obj.nextToken || null;
                return {items: obj.items, hasMore: !!obj.hasMore};
            }
        }
    } catch (error) {}
    try {
        const res = await fetchPage(key, mode, pg, glOverride);
        try {
            if (host.storage && res[0].length) {
                const st = streamState(key, mode);
                host.storage.set(cacheKey, JSON.stringify({
                    at: Date.now(), items: res[0], hasMore: res[1],
                    nextToken: st.tokens[pg + 1] || null,
                    seen: Array.from(st.seen).slice(-300),
                }));
            }
        } catch (error) {}
        return {items: res[0], hasMore: res[1]};
    } catch (error) {
        host.log("youtube page failed", key, String(error && error.message));
        return {items: [], hasMore: false};
    }
}

function modeOf(tid) {
    tid = str(tid);
    if (tid === "live") return ["live"];
    if (tid.indexOf("custom:") === 0) return ["search", tid.split(":").slice(1).join(":"), ""];
    if (tid === "home") return ["home"];
    if (tid === "shorts") return ["shorts"];
    if (tid.indexOf("channel:") === 0) return ["browse", tid.split(":").slice(1).join(":"), ""];
    if (tid.indexOf("browse:") === 0) {
        const rest = tid.split(":").slice(1).join(":");
        if (rest.indexOf("|") >= 0) {
            const parts = rest.split("|");
            return ["browse", parts[0], parts.slice(1).join("|")];
        }
        return ["browse", rest, ""];
    }
    if (tid.indexOf("preset:") === 0) return ["search", tid.split(":").slice(1).join(":"), ""];
    return ["search", tid, ""];
}

function parseExtend(extend, filterParam) {
    let ext = extend != null ? extend : filterParam;
    if (typeof ext === "string") {
        try { ext = JSON.parse(ext); }
        catch (error) {
            try { ext = Object.fromEntries(new URLSearchParams(ext)); }
            catch (error2) { ext = {}; }
        }
    }
    if (!ext || typeof ext !== "object") return {};
    const out = {};
    for (const k of Object.keys(ext)) {
        let v = ext[k];
        if (Array.isArray(v)) v = v.length ? v[0] : "";
        out[str(k)] = v == null ? "" : str(v);
    }
    return out;
}

function filterValues(extend, filterParam) {
    const ext = parseExtend(extend, filterParam);
    return {
        area: ext["地区"] || ext["area"] || "",
        timeCode: ext["时间"] || ext["time"] || "",
        tag: ext["标签"] || ext["tag"] || ext["cate"] || "",
        year: ext["年份"] || ext["year"] || "",
        series: ext["二级分类"] || ext["sub"] || ext["series"] || "",
    };
}

function timeAfter(code) {
    const pad = n => String(n).padStart(2, "0");
    const iso = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
    const today = new Date();
    if (code === "today") return iso(today);
    if (code === "week") {
        const d = new Date(today);
        d.setDate(d.getDate() - 7);
        return iso(d);
    }
    if (code === "month") return iso(new Date(today.getFullYear(), today.getMonth(), 1));
    if (code === "year") return iso(new Date(today.getFullYear(), 0, 1));
    return "";
}

function applyFilters(mode, extend, filterParam) {
    const fv = filterValues(extend, filterParam);
    const kind = mode[0];
    if (kind === "search" || kind === "preset") {
        let q = fv.series ? fv.series : mode[1];
        if (fv.tag) q = q + " " + fv.tag;
        if (fv.year && /^\d{4}$/.test(fv.year)) {
            const y = parseInt(fv.year, 10);
            q = q + " after:" + y + "-01-01 before:" + (y + 1) + "-01-01";
        } else {
            const after = timeAfter(fv.timeCode);
            if (after) q = q + " after:" + after;
        }
        return [["search", q, mode.length > 2 ? mode[2] : ""], fv.area];
    }
    if (kind === "shorts") {
        let q = fv.tag || "热门";
        if (fv.year && /^\d{4}$/.test(fv.year)) {
            const y = parseInt(fv.year, 10);
            q = q + " after:" + y + "-01-01 before:" + (y + 1) + "-01-01";
        } else {
            const after = timeAfter(fv.timeCode);
            if (after) q = q + " after:" + after;
        }
        return [["shorts", q], fv.area];
    }
    return [mode, fv.area];
}

function filtersOf(arg) {
    if (!arg || typeof arg !== "object") return null;
    if (arg.extend != null) return arg.extend;
    if (arg.filters != null) return arg.filters;
    if (arg.filter != null) return arg.filter;
    return null;
}

async function home() {
    const categories = CLASSES.map(c => ({id: c.type_id, name: c.type_name}));
    const res = await pageResult("home", ["home"], 1);
    return {categories: categories, items: res.items, hasMore: res.hasMore};
}

async function category(arg) {
    const tid = str(arg && arg.id);
    const pg = normPg(arg && arg.page);
    const ext = filtersOf(arg);
    const applied = applyFilters(modeOf(tid), ext, null);
    const mode = applied[0], area = applied[1];
    const fv = filterValues(ext, null);
    const key = "cat:" + tid + "|area=" + fv.area + "|time=" + fv.timeCode + "|tag=" + fv.tag + "|year=" + fv.year + "|sub=" + fv.series;
    const res = await pageResult(key, mode, pg, area);
    let items = res.items;
    if (fv.series) {
        const comps = [], singles = [], others = [];
        items.forEach((it, idx) => {
            const title = it.title || "";
            const cr = compRange(title);
            if (cr) comps.push([cr[0], cr[1], idx, it]);
            else if (isBinge(title)) comps.push([1, 999999, idx, it]);
            else {
                const ep = compEpisode(title);
                if (ep) singles.push([ep[0], idx, it]);
                else others.push(it);
            }
        });
        comps.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]) || (a[2] - b[2]));
        singles.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
        items = comps.map(x => x[3]).concat(singles.map(x => x[2]), others);
    }
    return {items: items, hasMore: res.hasMore, page: pg};
}

async function search(arg) {
    const pg = normPg(arg && arg.page);
    const keyword = str(arg && arg.keyword).trim();
    if (!keyword) return {items: [], hasMore: false, page: pg};
    const res = await pageResult("search:" + keyword, ["search", keyword, ""], pg);
    return {items: res.items, hasMore: res.hasMore, page: pg};
}

const relatedInflight = {};
function relatedOf(vid) {
    if (!relatedInflight[vid]) {
        relatedInflight[vid] = relatedFetch(vid).then(items => {
            delete relatedInflight[vid];
            return items;
        });
    }
    return relatedInflight[vid];
}

async function relatedFetch(vid) {
    // v1.0.4: related (next) is ~0.6-1.3s / ~500KB and used to be
    // the whole warm-detail wait. Cache the slim id+title list for
    // 30min so re-entering detail is zero-request.
    try {
        const raw = host.storage && host.storage.get("yt-related-v105:" + vid);
        if (raw) {
            const obj = JSON.parse(String(raw));
            if (obj && Array.isArray(obj.items) && Date.now() - (obj.at || 0) < 30 * 60 * 1000) return obj.items;
        }
    } catch (error) {}
    try {
        const data = await innertube("next", "VISIONOS", {videoId: vid}, {timeout: 8000});
        const items = harvest(data);
        const out = [];
        const seen = new Set();
        for (const it of items) {
            if (!it.id || it.id === vid || seen.has(it.id)) continue;
            seen.add(it.id);
            out.push({id: it.id, title: it.title});
            if (out.length >= 20) break;
        }
        try {
            if (host.storage) host.storage.set("yt-related-v105:" + vid, JSON.stringify({at: Date.now(), items: out}));
        } catch (error) {}
        return out;
    } catch (error) {
        return [];
    }
}


// ---- v1.0.2 play path ----
// Root cause of the 4K HTTP 404 / silent playback: every HLS variant
// playlist in the VISIONOS/IOS master is VIDEO-ONLY (itag 229-312 avc,
// 602-628 vp9) with audio as a separate EXT-X-MEDIA rendition. Returning
// a variant playlist alone (v1.0.1) gives no audio, and the 4K vp9 fMP4
// variant (EXT-X-MAP) 404s in the app player. The only HLS URL that
// carries audio+video is the master playlist; the player then adapts.
// So all HLS lines return the master (quality lines only appear when the
// master actually has that height), and the fast-start line uses the
// muxed itag18 mp4 when it probes OK.
const streamCache = {};
const STREAM_TTL = 30 * 60 * 1000;

function cacheGet(vid) {
    const now = Date.now();
    const mem = streamCache[vid];
    if (mem && now - mem.at < STREAM_TTL) return mem;
    try {
        const raw = host.storage && host.storage.get("yt-stream-v111:" + vid);
        if (raw) {
            const obj = JSON.parse(raw);
            if (obj && obj.url && now - obj.at < STREAM_TTL) { streamCache[vid] = obj; return obj; }
        }
    } catch (error) {}
    return null;
}

function cacheSet(vid, obj) {
    obj.at = Date.now();
    streamCache[vid] = obj;
    try { if (host.storage) host.storage.set("yt-stream-v111:" + vid, JSON.stringify(obj)); } catch (error) {}
    return obj;
}



// ---- v1.0.8 true quality lines ----
// v1.0.2-1.0.7 every HLS line returned the SAME master URL, so
// switching lines changed nothing (player adapts). Now the master
// is parsed once (25KB, background during detail) and each line
// gets a custom single-variant master as hlsManifest: the target
// variant + its EXT-X-MEDIA audio rendition, verbatim from the
// real master. App localization (HLSLocal.prepare) would normally
// follow bestVariant() into the video-only variant playlist and
// drop audio; appending "?a=|" to the variant/audio URLs makes
// java.net.URI resolve() throw (illegal char), so bestVariant
// returns null, prepare keeps the custom master text as-is
// (ad filter returns no-EXTINF text unchanged), and the player
// plays the local master file: one locked quality + audio.
// googlevideo ignores the extra query (verified 200 raw and
// %7C-encoded). Stream url also gets a per-line ?q= suffix so
// the app local-playlist filename (md5 of url) differs per line.
const TIER_HEIGHTS = [360, 480, 720, 1080, 1440, 2160, 4320];
const tiersInflight = {};

// v1.0.11: cropped widescreen videos have NO standard heights at
// all (e.g. 3840x1612 / 1920x806 / 640x268 for a 2.39:1 film), so
// exact-height tier matching found zero tiers, detail fell back to
// a single "1612p" line, and play() did not recognize that suffix
// (vid stayed "vid@1612p", fetchMaster failed -> line unavailable,
// app fell back to 流畅). YouTube labels such formats by WIDTH tier
// (verified via yt-dlp: 640x268=360p, 1280x536=720p, 3840x1608=
// 2160p), so normalize every variant/format to its nominal tier:
// landscape by standard width, portrait/square by short side, and
// an exact standard height wins when aspect is not cropped-wide
// (640x480 is 480p, 2560x1080 is 1080p).
const TIER_WIDTHS = [[256, 144], [426, 240], [640, 360], [854, 480],
    [1280, 720], [1920, 1080], [2560, 1440], [3840, 2160], [7680, 4320]];
function nominalTier(w, h) {
    w = parseInt(w, 10) || 0;
    h = parseInt(h, 10) || 0;
    if (!h) return 0;
    if (!w) return h;
    if (w <= h) {
        let best = 0, bestErr = 1e9;
        for (const t of [144, 240, 360, 480, 720, 1080, 1440, 2160, 4320]) {
            const err = Math.abs(Math.log(w / t));
            if (err < bestErr) { bestErr = err; best = t; }
        }
        return bestErr < 0.22 ? best : w;
    }
    if (TIER_HEIGHTS.includes(h) || h === 144 || h === 240) return h;
    let best = 0, bestErr = 1e9;
    for (const [tw, t] of TIER_WIDTHS) {
        const err = Math.abs(Math.log(w / tw));
        if (err < bestErr) { bestErr = err; best = t; }
    }
    if (bestErr < 0.06) return best;
    // Nonstandard width too: snap height if close, else keep actual.
    let bh = 0; bestErr = 1e9;
    for (const t of [144, 240, 360, 480, 720, 1080, 1440, 2160, 4320]) {
        const err = Math.abs(Math.log(h / t));
        if (err < bestErr) { bestErr = err; bh = t; }
    }
    return bestErr < 0.22 ? bh : h;
}

function parseMasterTiers(text) {
    const lines = String(text || "").split("\n").map(l => l.trim()).filter(Boolean);
    const media = {};
    for (const l of lines) {
        if (l.startsWith("#EXT-X-MEDIA") && l.includes("TYPE=AUDIO")) {
            const gid = /GROUP-ID="([^"]+)"/.exec(l);
            if (gid) media[gid[1]] = l;
        }
    }
    const vars = [];
    for (let i = 0; i < lines.length; i++) {
        const l = lines[i];
        if (!l.startsWith("#EXT-X-STREAM-INF")) continue;
        const url = lines[i + 1] || "";
        if (!url || url.startsWith("#")) continue;
        const res = /RESOLUTION=(\d+)x(\d+)/.exec(l);
        const bw = /BANDWIDTH=(\d+)/.exec(l);
        const audio = /AUDIO="([^"]+)"/.exec(l);
        const vw = res ? parseInt(res[1], 10) : 0;
        const vh = res ? parseInt(res[2], 10) : 0;
        vars.push({height: nominalTier(vw, vh), width: vw, actualHeight: vh,
                   bw: bw ? parseInt(bw[1], 10) : 0,
                   codec: l.includes("avc1") ? 0
                       : l.includes("vp09.00") ? 1
                       : l.includes("av01") ? 2 : 3,
                   audio: audio ? audio[1] : "",
                   line: l, url: url});
    }
    if (!vars.length || !Object.keys(media).length) return null;
    const tiers = {};
    // v1.0.11: group by NOMINAL tier (see nominalTier); also keep
    // any nonstandard nominal >=360 so no playable height is dropped.
    const tierKeys = Array.from(new Set(vars.map(v => v.height)))
        .filter(h => h >= 360).sort((a, b) => a - b);
    for (const h of tierKeys) {
        let cands = vars.filter(v => v.height === h && media[v.audio]);
        if (!cands.length) continue;
        // v1.0.10: >1080p tiers exist ONLY as VP9 fMP4 (EXT-X-MAP)
        // in the HLS master -- no avc1 above 1080p on any client.
        // Prefer avc1, then VP9 profile0 8-bit, then AV1, last VP9
        // profile2 HDR 10-bit; within a codec class take the LOWEST
        // bandwidth (old code took highest bw, which picked the
        // 10-bit HDR variant at 32.6Mbps over 8-bit at 28Mbps and
        // made >1080p lines stall/fail on the phone).
        cands.sort((a, b) => (a.codec - b.codec) || (a.bw - b.bw));
        const v = cands[0];
        tiers[h] = {height: h, width: v.width, actualHeight: v.actualHeight,
                    bw: v.bw, media: media[v.audio], line: v.line, url: v.url};
    }
    return Object.keys(tiers).length ? tiers : null;
}

function tierManifest(tier) {
    const media = tier.media.replace(/URI="([^"]+)"/, 'URI="$1?a=|"');
    return "#EXTM3U\n#EXT-X-INDEPENDENT-SEGMENTS\n" + media + "\n" +
           tier.line + "\n" + tier.url + "?a=|\n";
}

function pickTier(tiers, targetH) {
    if (!tiers) return null;
    if (tiers[targetH]) return tiers[targetH];
    const hs = Object.keys(tiers).map(Number).sort((a, b) => a - b);
    // v1.0.11: a raw-height request (old "1612p" line) matches the
    // tier whose ACTUAL variant height it is (1612 -> nominal 2160),
    // instead of degrading to the nearest lower nominal tier.
    for (const h of hs) {
        const ah = tiers[h].actualHeight;
        if (ah && Math.abs(ah - targetH) <= Math.max(2, targetH * 0.03)) return tiers[h];
    }
    let best = null;
    for (const h of hs) if (h <= targetH) best = tiers[h];
    return best || tiers[hs[0]];
}

async function loadTiers(vid, entry) {
    if (!entry || !entry.url) return null;
    if (entry.tiers) return entry.tiers;
    if (entry.tiersState === "none") return null;
    if (!tiersInflight[vid]) {
        tiersInflight[vid] = (async () => {
            try {
                const resp = await host.http.get(entry.url,
                    {headers: {"User-Agent": entry.ua || UA_VIS}, timeout: 8000});
                const tiers = resp.status === 200 ? parseMasterTiers(resp.body) : null;
                const cur = cacheGet(vid) || entry;
                cur.tiers = tiers;
                cur.tiersState = tiers ? "ok" : "none";
                cacheSet(vid, cur);
                return tiers;
            } catch (error) {
                return null;
            } finally {
                delete tiersInflight[vid];
            }
        })();
    }
    return tiersInflight[vid];
}

function slimDetails(vd) {
    vd = vd || {};
    return {title: vd.title || "", author: vd.author || "",
        shortDescription: (vd.shortDescription || "").slice(0, 800),
        lengthSeconds: vd.lengthSeconds || "", isLiveContent: !!vd.isLiveContent,
        thumbnail: vd.thumbnail || {}};
}

async function fetchMaster(vid) {
    // Fastest reliable HLS source first: VISIONOS, then IOS.
    // v1.0.3: some videos (e.g. AZ65Z7RmmHQ) bot-check harder than
    // others: VISIONOS without/with a stale visitorData returns
    // LOGIN_REQUIRED while a fresh visitorData returns OK+HLS, and IOS
    // returns OK but no hlsManifestUrl at all (ciphered adaptive only),
    // so the old VISIONOS->IOS walk dead-ended. On LOGIN_REQUIRED,
    // refresh visitorData and retry VISIONOS once right here so detail
    // prefetch recovers too, not only play.
    let lastStatus = "";
    let refreshed = false;
    const order = ["VISIONOS", "IOS"];
    for (let i = 0; i < order.length; i++) {
        const clientName = order[i];
        let r;
        try { r = await playerOf(vid, clientName); } catch (error) { continue; }
        const ps = (r && r.playabilityStatus) || {};
        if (ps.status && ps.status !== "OK") {
            lastStatus = ps.status;
            if (ps.status === "LOGIN_REQUIRED" && clientName === "VISIONOS" && !refreshed) {
                refreshed = true;
                try {
                    visitorData = "";
                    if (host.storage) host.storage.set("yt-visitor-v101", "");
                    await ensureVisitor(true);
                    i--; // retry VISIONOS with the fresh visitorData
                } catch (error) {}
            }
            continue;
        }
        const sd = ((r || {}).streamingData || {});
        const hls = sd.hlsManifestUrl || "";
        if (hls) {
            // v1.0.4: heights come from adaptiveFormats in this same
            // player response (verified identical to the master
            // playlist RESOLUTION set), so detail no longer downloads
            // the ~25KB master manifest just to list quality lines.
            const heights = new Set();
            for (const f of (sd.adaptiveFormats || [])) {
                // v1.0.11: nominal tier, not raw height (cropped
                // films: 3840x1612 must list as 4K, not "1612p").
                if (f && f.height) heights.add(nominalTier(f.width, f.height));
            }
            return {url: hls, ua: CLIENT_UA[clientName], status: "OK",
                    heights: Array.from(heights).sort((a, b) => a - b),
                    details: (r || {}).videoDetails || {}};
        }
        if (!lastStatus) lastStatus = "NO_HLS";
    }
    return {url: "", ua: UA_VIS, status: lastStatus, heights: [], details: {}};
}

// In-flight mp4 resolutions by vid, so detail's background probe and
// a play call in the same JS env share one resolution.
const mp4Inflight = {};
function muxedMp4Shared(vid) {
    if (!mp4Inflight[vid]) {
        mp4Inflight[vid] = muxedMp4(vid).catch(() => null).then(mp4 => {
            delete mp4Inflight[vid];
            const entry = cacheGet(vid);
            if (entry) {
                entry.mp4 = mp4;
                entry.mp4State = mp4 ? "ok" : "none";
                cacheSet(vid, entry);
            }
            return mp4;
        });
    }
    return mp4Inflight[vid];
}

async function prefetchStream(vid) {
    const hit = cacheGet(vid);
    if (hit) {
        // Entry cached but mp4 never resolved (env died mid-probe):
        // restart it in the background, detail still returns now.
        if (!hit.mp4 && hit.mp4State !== "none" && hit.mp4State !== "ok") muxedMp4Shared(vid);
        if (!hit.tiers && hit.tiersState !== "none") loadTiers(vid, hit).catch(() => null);
        return hit;
    }
    // v1.0.4: master fetch and mp4 resolution start together, and
    // detail does NOT wait for the mp4 probe (googlevideo probe TTFB
    // is ~1.3s and cannot be skipped: ANDROID_VR itag18 probes 403
    // on about half the videos). The entry is cached immediately
    // with mp4State=pending; the probe updates the cache in the
    // background, and play races it against the HLS line.
    const mp4P = muxedMp4Shared(vid);
    const got = await fetchMaster(vid);
    if (!got.url) { mp4P.catch(() => null); return null; }
    const entry = {url: got.url, ua: got.ua, heights: got.heights || [],
                   details: slimDetails(got.details), mp4: null, mp4State: "pending"};
    cacheSet(vid, entry);
    // If the probe already finished, fold it in synchronously.
    loadTiers(vid, entry).catch(() => null);
    const raced = await Promise.race([mp4P, Promise.resolve("pending")]);
    if (raced !== "pending") {
        entry.mp4 = raced;
        entry.mp4State = raced ? "ok" : "none";
        cacheSet(vid, entry);
    }
    return entry;
}

async function probeUrl(url, ua) {
    try {
        const resp = await host.http.get(url, {headers: {"User-Agent": ua, "Range": "bytes=0-0"}, timeout: 4000});
        return resp.status === 200 || resp.status === 206;
    } catch (error) { return false; }
}

async function muxedMp4(vid) {
    // itag18 muxed 360p (video+audio in one file). v1.0.6: ANDROID
    // client ONLY. ANDROID_VR itag18 requires a bounded Range header
    // (measured 10/10 videos: no-Range 403, open Range 403, bounded
    // Range 206); the app player sends no Range on first load and the
    // plugin cannot set a Range header (allowed headers are only
    // referer/user-agent/origin/accept/accept-language), so VR mp4
    // always failed in the player even though our bounded-Range probe
    // passed. ANDROID itag18 answers no-Range 200 (player-compatible,
    // ffprobe: h264+aac). When ANDROID has no muxed format, return
    // null and the caller falls back to the HLS master instead of
    // handing the player a URL that 403s.
    const clients = ["ANDROID"];
    const results = await Promise.all(clients.map(clientName =>
        playerOf(vid, clientName).catch(() => null)));
    for (let i = 0; i < clients.length; i++) {
        const r = results[i];
        if (!r) continue;
        const fmts = (((r || {}).streamingData || {}).formats || []).filter(f => f && f.url);
        fmts.sort((a, b) => (a.itag === 18 ? 0 : 1) - (b.itag === 18 ? 0 : 1));
        for (const f of fmts) {
            if (await probeUrl(f.url, CLIENT_UA[clients[i]])) {
                return {url: f.url, ua: CLIENT_UA[clients[i]]};
            }
        }
    }
    return null;
}

async function detail(arg) {
    const vid = str(arg && arg.id);
    if (!vid) throw host.error("E_PARSE", "missing id");
    let title = vid;
    let author = "";
    let desc = "";
    let cover = "https://i.ytimg.com/vi/" + vid + "/hqdefault.jpg";
    let remarks = "";
    const detailStart = Date.now();
    const prefetchP = prefetchStream(vid).catch(() => null);
    const relatedP = relatedOf(vid);
    try {
        const entry = await prefetchP;
        const vd = (entry && entry.details) || {};
        if (vd && Object.keys(vd).length) {
            title = vd.title || vid;
            author = vd.author || "";
            desc = (vd.shortDescription || "").slice(0, 800);
            const thumbs = ((vd.thumbnail || {}).thumbnails) || [];
            if (thumbs.length) cover = thumb(thumbs);
            const ls = parseInt(vd.lengthSeconds || 0, 10) || 0;
            if (ls) remarks = Math.floor(ls / 60) + ":" + String(ls % 60).padStart(2, "0");
            if (vd.isLiveContent) remarks = "直播";
        }
    } catch (error) {
        host.log("youtube detail player failed", vid, String(error && error.message));
    }
    if (title === vid) {
        try {
            const resp = await host.http.get("https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=" + vid + "&format=json", {headers: {"User-Agent": UA_WEB}, timeout: 30000});
            const oe = JSON.parse(resp.body || "{}");
            title = oe.title || vid;
            author = oe.author_name || "";
            if (oe.thumbnail_url) cover = oe.thumbnail_url;
        } catch (error) {
            host.log("youtube oembed failed", vid, String(error && error.message));
        }
    }
    const entry = await prefetchP;
    // v1.0.5: nonexistent/private video used to render a fake
    // detail page (title = videoId, lines that always fail).
    if (!entry && title === vid) {
        throw host.error("E_PLAYBACK", "YouTube 视频不存在或需登录/年龄验证,换一部再试");
    }
    const heights = (entry && entry.heights) || [];
    const maxH = heights.length ? heights[heights.length - 1] : 0;
    // v1.0.8: one line per real quality tier present in the
    // master; each line now locks that height (see tier code).
    const lineNames = ["流畅"];
    if (!heights.length) {
        lineNames.push("720p", "1080p");
    } else {
        // v1.0.11: heights are nominal tiers; list every tier above
        // 流畅, including any nonstandard one, so no line is lost.
        for (const h of heights) {
            if (h <= 360) continue;
            lineNames.push(h === 2160 ? "4K VP9" : h === 4320 ? "8K VP9"
                : h > 1080 ? h + "p VP9" : h + "p");
        }
    }
    // v1.0.9: episode id MUST differ per line. App EpisodeCache.key
    // is vid + media.hashCode (no line), and epVid is derived from
    // the episode id alone, so identical ids across lines made line
    // switching hit the first line's resolved cache (180s TTL) and
    // play() was never re-called: UI showed 4K, badge stayed 360P.
    const lines = lineNames.map(name => ({name: name, line: name,
        episodes: [{id: vid + "@" + name, name: "正片"}]}));
    // v1.0.4: cap the related wait at ~1.5s from detail start. The
    // next response is ~500KB and on a slow node it alone held the
    // detail page; if it misses the cap, detail returns without the
    // related line this once and the fetch still lands in cache.
    let rel = [];
    if (typeof setTimeout === "function") {
        const remain = 1500 - (Date.now() - detailStart);
        rel = remain > 0
            ? await Promise.race([relatedP, new Promise(resolve => setTimeout(() => resolve([]), remain))])
            : await Promise.race([relatedP, Promise.resolve([])]);
    } else {
        rel = await relatedP;
    }
    if (rel.length) {
        const eps = [];
        for (const ri of rel) {
            const rt = (ri.title || "").replace(/\$/g, "").replace(/#/g, "");
            if (ri.id && rt) eps.push({id: ri.id, name: rt});
        }
        if (eps.length) lines.push({name: "相关视频", episodes: eps});
    }
    const out = {id: vid, title: cleanTitle(title), desc: desc, cover: cover, episodes: [{id: vid, name: "正片"}], totalEps: 1, lines: lines};
    if (author) out.author = author;
    if (remarks) out.remarks = remarks;
    return out;
}



// v1.0.7 silent-HLS fix. Root cause (APK 1.0.38 reverse
// engineering, EpisodeCache.localPlaylist + HLSLocal.prepare):
// the app localizes every non-live HLS stream for ad-stripping:
// it fetches the master, keeps only the highest-bandwidth variant
// playlist and discards EXT-X-MEDIA audio renditions. A guard
// abandons localization when a fetched playlist matches
// /#EXT-X-MEDIA:[^\n]*TYPE=AUDIO[^\n]*URI=/, but YouTube writes
// URI first and TYPE=AUDIO after it, so the guard never fires
// and the localized playlist is video-only = silent playback.
// Supplying hlsManifest whose sole variant URL fetch fails makes
// prepare() throw, localPlaylist returns null, and the player
// streams the remote master directly with its audio renditions
// (Media3 DefaultTrackSelector picks DEFAULT=YES audio).
// The variant URL is a deliberately invalid googlevideo manifest
// (verified HTTP 403); it is never played.
const HLS_DIRECT_MANIFEST = "#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=1\nhttps://manifest.googlevideo.com/api/manifest/hls_variant/invalid/index.m3u8\n";
function hlsStream(url, ua, name, manifest, qtag) {
    return {url: url + (qtag ? "?q=" + qtag : ""), format: "hls",
            headers: {"User-Agent": ua || UA_VIS}, name: name,
            hlsManifest: manifest || HLS_DIRECT_MANIFEST};
}

const LINE_HEIGHT = {"流畅": 360, "360p直链": 360, "480p": 480,
    "720p": 720, "HLS高清": 720, "1080p": 1080, "1440p": 1440,
    "1440p VP9": 1440, "4K": 2160, "4K VP9": 2160, "8K": 4320,
    "8K VP9": 4320};

function tierName(h) {
    return h === 360 ? "流畅" : h === 2160 ? "4K VP9" : h === 4320 ? "8K VP9"
        : h > 1080 ? h + "p VP9" : h + "p";
}

// v1.0.11: any "NNNp" / "NNNp VP9" line name parses to its height,
// not just the standard table -- a nonstandard line (old cached
// detail pages may still carry e.g. "1612p") must resolve to the
// nearest tier instead of poisoning the vid (see play suffix).
function lineHeight(flag) {
    if (LINE_HEIGHT[flag]) return LINE_HEIGHT[flag];
    const m = /^(\d+)p(?: VP9)?$/.exec(String(flag || ""));
    return m ? parseInt(m[1], 10) : 0;
}

// v1.0.9: return EVERY tier as its own stream (selected first).
// App maps stream name -> HGStream.quality and selectStream()
// switches streams natively without re-resolving, so quality
// switching works even inside one line; the per-line episode id
// (above) additionally forces a fresh resolve on line switches.
async function tierStreams(vid, entry, flag) {
    const targetH = lineHeight(flag) || 720;
    const tiers = entry.tiers || await loadTiers(vid, entry).catch(() => null);
    const tier = pickTier(tiers, targetH);
    if (!tier) {
        const name = "YouTube" + (flag ? " " + flag : "");
        return [hlsStream(entry.url, entry.ua, name, null, String(targetH))];
    }
    const hs = Object.keys(tiers).map(Number).sort((a, b) => a - b);
    // v1.0.10: fallback order = nearest lower tier first, so a
    // stalling 4K VP9 line degrades to 1440/1080, not to 360.
    const ordered = [tier.height]
        .concat(hs.filter(h => h < tier.height).reverse())
        .concat(hs.filter(h => h > tier.height));
    return ordered.map(h => hlsStream(entry.url, entry.ua,
        tierName(h), tierManifest(tiers[h]), String(h)));
}

// v1.0.9: muxed mp4 first, HLS tiers after it (when already
// resolved) so the app quality selector still offers every tier.
async function mp4Streams(vid, mp4) {
    const head = {url: mp4.url, format: "mp4",
                  headers: {"User-Agent": mp4.ua}, name: "流畅"};
    const entry = cacheGet(vid);
    if (entry && entry.url && entry.tiers) {
        const rest = (await tierStreams(vid, entry, "720p"))
            .filter(st => st.name !== "流畅");
        return [head].concat(rest);
    }
    return [head];
}

async function play(arg) {
    let vid = str((arg && arg.episodeId) || (arg && arg.id));
    if (!vid) throw host.error("E_PARSE", "missing episode id");
    let flag = str(arg && arg.line);
    // v1.0.9: episode ids are "vid@lineName" per quality line (see
    // detail); the suffix is authoritative for the requested tier.
    const at = vid.lastIndexOf("@");
    if (at > 0 && lineHeight(vid.slice(at + 1))) {
        flag = vid.slice(at + 1);
        vid = vid.slice(0, at);
    } else if (at > 0) {
        // v1.0.11: YouTube ids never contain "@"; any other suffix
        // is a line tag from an older detail page -- strip it so it
        // cannot poison fetchMaster/cache lookups.
        vid = vid.slice(0, at);
    }
    // Fast-start line: muxed 360p mp4 (probed), else HLS.
    // v1.0.4: when the mp4 is not already cached, race its
    // resolution (player + ~1.3s probe) against the HLS master
    // fetch and return whichever is ready first, instead of making
    // the user wait out the probe serially (cold 流畅 play was
    // 2.6-9.5s). The loser still finishes into the cache.
    if (flag === "流畅" || flag === "360p直链") {
        const cached = cacheGet(vid);
        if (cached && cached.mp4) return {streams: await mp4Streams(vid, cached.mp4)};
        if (!cached || cached.mp4State === "pending" || !cached.mp4State) {
            const mp4P = muxedMp4Shared(vid);
            const hlsP = (cached && cached.url)
                ? Promise.resolve({url: cached.url, ua: cached.ua})
                : fetchMaster(vid).then(got => {
                    if (got.url) {
                        cacheSet(vid, {url: got.url, ua: got.ua, heights: got.heights || [],
                                       details: slimDetails(got.details), mp4: null, mp4State: "pending"});
                        return {url: got.url, ua: got.ua};
                    }
                    return null;
                }).catch(() => null);
            // v1.0.6: do NOT race HLS first. The muxed mp4 carries its
            // audio track in-file; the HLS master's audio is a separate
            // EXT-X-MEDIA rendition which the app player does not
            // reliably select (user report: HLS line plays silent).
            // Wait for the mp4 verdict (detail usually prefetched it;
            // cold wait is one player call + probe), HLS is fallback.
            // v1.0.8: cap the mp4 wait at 1.2s. The 360p tier HLS
            // now carries audio too, so a slow mp4 probe (measured
            // 3.6s) must not hold up fast-start; probe keeps
            // running into cache for next time.
            const mp4First = typeof setTimeout === "function"
                ? await Promise.race([mp4P, new Promise(r => setTimeout(() => r(null), 1200))])
                : await mp4P;
            const first = mp4First ? {kind: "mp4", mp4: mp4First}
                : await hlsP.then(hls => hls ? {kind: "hls", hls: hls} : null);
            if (first && first.kind === "mp4") {
                return {streams: await mp4Streams(vid, first.mp4)};
            }
            if (first && first.kind === "hls") {
                const e2 = cacheGet(vid) || {url: first.hls.url, ua: first.hls.ua};
                return {streams: await tierStreams(vid, e2, "流畅")};
            }
            // Both raced to null: wait for the mp4 verdict, then the
            // generic path below retries / errors with the status.
            const mp4 = await mp4P;
            if (mp4) return {streams: await mp4Streams(vid, mp4)};
        }
        // mp4State === "none": known unavailable, fall through to HLS
    }
    // Cache hit (detail prefetched): zero requests.
    const hit = cacheGet(vid);
    if (hit && hit.url) {
        return {streams: await tierStreams(vid, hit, flag)};
    }
    for (let round = 0; round < 2; round++) {
        const got = await fetchMaster(vid);
        if (got.url) {
            const entry = cacheSet(vid, {url: got.url, ua: got.ua, heights: got.heights || [], details: slimDetails(got.details), mp4: null, mp4State: "pending"});
            muxedMp4Shared(vid);
            return {streams: await tierStreams(vid, entry, flag)};
        }
        if (got.status === "LOGIN_REQUIRED" && round === 0) {
            visitorData = "";
            try { if (host.storage) host.storage.set("yt-visitor-v101", ""); } catch (error) {}
            await ensureVisitor(true);
            continue;
        }
        // Last resort: muxed mp4 from ANDROID.
        const mp4 = await muxedMp4Shared(vid);
        if (mp4) return {streams: [{url: mp4.url, format: "mp4", headers: {"User-Agent": mp4.ua}, name: "YouTube"}]};
        throw host.error("E_PLAYBACK", "YouTube 取流失败" + (got.status ? " (" + got.status + ")" : "") + ": 该视频可能需登录/年龄验证,或当前节点被 YouTube 风控,换节点或换一部再试");
    }
}

export default {home: home, category: category, search: search, detail: detail, play: play};
