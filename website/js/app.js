import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInAnonymously,
  signOut,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  addDoc,
  getDocs,
  deleteDoc,
  query,
  orderBy,
  serverTimestamp,
  updateDoc,
  increment,
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-firestore.js";
import {
  getStorage,
  ref,
  uploadBytes,
  getDownloadURL,
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-storage.js";
import { ADMIN_EMAIL, firebaseConfig, isFirebaseConfigured } from "./config.js";

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];

const defaultCustomSettings = {
  spotlightSize: 220,
  spotlightClarity: 100,
  tiltStrength: 100,
  bgOpacity: 72,
  cursorPulse: true,
  gridGrain: true,
};

const typeLabels = { news: "خبر", file: "ملف", website: "موقع" };
const typeActions = { news: "قراءة الخبر", file: "عرض الملف", website: "زيارة الموقع" };

const DEMO_POSTS = [
  {
    id: "demo-news-1",
    type: "news",
    title: "شاشات OLED شفافة تدخل الأجهزة المحمولة",
    body: "شركات التقنية تختبر لوحات OLED شبه شفافة لهواتف قابلة للطي، مع استهلاك طاقة أقل وتباين أعلى في الإضاءة المنخفضة.",
    imageUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1400&q=80",
    views: 128,
    createdAt: Date.now() - 86400000 * 1,
    featured: true,
    demo: true,
  },
  {
    id: "demo-news-2",
    type: "news",
    title: "نماذج لغوية أصغر تعمل على الجهاز دون سحابة",
    body: "توجه جديد يدفع الذكاء الاصطناعي للعمل محلياً لحماية الخصوصية وتقليل زمن الاستجابة في التطبيقات اليومية.",
    imageUrl: "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=1400&q=80",
    views: 96,
    createdAt: Date.now() - 86400000 * 3,
    demo: true,
  },
  {
    id: "demo-web-1",
    type: "website",
    title: "MDN Web Docs",
    body: "مرجع مفتوح لتوثيق HTML وCSS وJavaScript وواجهات الويب الحديثة، مناسب للمبتدئين والمحترفين.",
    websiteUrl: "https://developer.mozilla.org",
    imageUrl: "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?auto=format&fit=crop&w=1400&q=80",
    views: 210,
    createdAt: Date.now() - 86400000 * 5,
    demo: true,
  },
  {
    id: "demo-web-2",
    type: "website",
    title: "Can I Use",
    body: "تحقق من دعم المتصفحات لأي خاصية ويب قبل استخدامها في الإنتاج، مع جداول توافق واضحة.",
    websiteUrl: "https://caniuse.com",
    imageUrl: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1400&q=80",
    views: 174,
    createdAt: Date.now() - 86400000 * 6,
    demo: true,
  },
  {
    id: "demo-file-1",
    type: "file",
    title: "دليل أمن كلمات المرور (PDF)",
    body: "ملخص عملي لإنشاء كلمات مرور قوية، تفعيل التحقق بخطوتين، وتجنب التصيّد في البريد والرسائل.",
    fileUrl: "https://www.w3.org/WAI/WCAG21/quickref/",
    fileName: "password-guide.pdf",
    imageUrl: "https://images.unsplash.com/photo-1488590528505-98d2b5aba04b?auto=format&fit=crop&w=1400&q=80",
    views: 64,
    createdAt: Date.now() - 86400000 * 2,
    demo: true,
  },
  {
    id: "demo-file-2",
    type: "file",
    title: "قائمة أوامر Git الأساسية",
    body: "ورقة واحدة تجمع أوامر النسخ والدمج والفروع وحل التعارضات لاستخدامها كمرجع سريع أثناء العمل.",
    fileUrl: "https://git-scm.com/docs",
    fileName: "git-cheatsheet",
    imageUrl: "https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1400&q=80",
    views: 88,
    createdAt: Date.now() - 86400000 * 4,
    demo: true,
  },
];

const state = {
  user: null,
  posts: [],
  filter: "all",
  search: "",
  sort: "newest",
  configured: isFirebaseConfigured(),
  app: null,
  auth: null,
  db: null,
  storage: null,
  settings: loadSettings(),
  previewImage: "",
  imageFile: null,
  lastCreatedId: null,
};

function loadSettings() {
  try {
    const saved = localStorage.getItem("tech_3d_settings");
    return saved ? { ...defaultCustomSettings, ...JSON.parse(saved) } : { ...defaultCustomSettings };
  } catch {
    return { ...defaultCustomSettings };
  }
}

function saveSettings() {
  localStorage.setItem("tech_3d_settings", JSON.stringify(state.settings));
}

function applySettings() {
  const root = document.documentElement;
  root.style.setProperty("--spotlight-radius", `${state.settings.spotlightSize}px`);
  root.style.setProperty("--spotlight-clarity", state.settings.spotlightClarity);
  root.style.setProperty("--tilt-scale", state.settings.tiltStrength / 100);
  root.style.setProperty("--bg-veil-opacity", state.settings.bgOpacity / 100);
  $("#glow")?.classList.toggle("pulse-active", state.settings.cursorPulse);
  $(".grain")?.classList.toggle("hidden", !state.settings.gridGrain);
}

function syncSettingsUi() {
  $("#spotlightSizeInput").value = state.settings.spotlightSize;
  $("#spotlightSizeVal").textContent = `${state.settings.spotlightSize}px`;
  $("#spotlightClarityInput").value = state.settings.spotlightClarity;
  $("#spotlightClarityVal").textContent = `${state.settings.spotlightClarity}%`;
  $("#tiltStrengthInput").value = state.settings.tiltStrength;
  $("#tiltStrengthVal").textContent = `${state.settings.tiltStrength}%`;
  $("#bgOpacityInput").value = state.settings.bgOpacity;
  $("#bgOpacityVal").textContent = `${state.settings.bgOpacity}%`;
  $("#cursorPulseToggle").checked = state.settings.cursorPulse;
  $("#gridGrainToggle").checked = state.settings.gridGrain;
}

function isAdmin() {
  return Boolean(state.user?.email && state.user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

function toast(text, ok = true) {
  const el = $("#toast");
  el.textContent = text;
  el.style.borderColor = ok ? "rgba(255,255,255,.28)" : "rgba(255,120,120,.45)";
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 2800);
}

function initFirebase() {
  showSkeletons();
  if (!state.configured) {
    $("#firebaseNotice").textContent = "الوضع المحلي مفعّل: يمكنك نشر المحتوى الآن، وسيُحفظ على هذا المتصفح حتى يتم ربط Firebase لاحقًا.";
    $("#firebaseNotice").classList.add("show");
    syncAuthUi();
    loadLocalPosts();
    render();
    return;
  }
  state.app = initializeApp(firebaseConfig);
  state.auth = getAuth(state.app);
  state.db = getFirestore(state.app);
  state.storage = getStorage(state.app);
  onAuthStateChanged(state.auth, async (user) => {
    state.user = user;
    syncAuthUi();
    await loadPosts();
    if (isAdmin()) await loadInboxCount();
  });
}

function showSkeletons() {
  $("#postsGrid").innerHTML = Array.from({ length: 6 }, () => `<div class="skeleton"></div>`).join("");
}

function syncAuthUi() {
  const chip = $("#userChip");
  if (!state.configured) {
    chip.classList.remove("show");
    $("#logoutBtn").hidden = true;
    $("#loginGoogle").hidden = true;
    $("#loginGuest").hidden = true;
    $("#publishBtn").hidden = false;
    $("#inboxBtn").hidden = true;
    return;
  }
  if (state.user) {
    chip.textContent = isAdmin() ? "الناشر" : state.user.isAnonymous ? "ضيف" : state.user.displayName || state.user.email;
    chip.classList.add("show");
    $("#logoutBtn").hidden = false;
    $("#loginGoogle").hidden = true;
    $("#loginGuest").hidden = true;
  } else {
    chip.classList.remove("show");
    $("#logoutBtn").hidden = true;
    $("#loginGoogle").hidden = false;
    $("#loginGuest").hidden = false;
  }
  const canSeePublish = !state.configured || isAdmin();
  $("#publishBtn").hidden = !canSeePublish;
  $("#inboxBtn").hidden = !isAdmin();
}

async function loginGoogle() {
  if (!state.auth) return toast("أضف إعدادات Firebase أولاً", false);
  try {
    await signInWithPopup(state.auth, new GoogleAuthProvider());
    toast("تم تسجيل الدخول بجوجل");
  } catch (err) {
    toast(err.message || "تعذر تسجيل الدخول", false);
  }
}

async function loginGuest() {
  if (!state.auth) return toast("أضف إعدادات Firebase أولاً", false);
  try {
    await signInAnonymously(state.auth);
    toast("دخلت كضيف — التعليقات تصل للناشر فقط");
  } catch (err) {
    toast(err.message || "تعذر دخول الضيف", false);
  }
}

async function logout() {
  if (!state.auth) return;
  await signOut(state.auth);
  toast("تم تسجيل الخروج");
}

function loadLocalPosts() {
  const saved = JSON.parse(localStorage.getItem("tech_posts") || "[]").filter((p) => p.type !== "tool");
  state.posts = saved.length ? saved : [...DEMO_POSTS];
}

function saveLocalPosts() {
  try {
    localStorage.setItem("tech_posts", JSON.stringify(state.posts.filter((p) => !p.demo)));
    return true;
  } catch (e) {
    if (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED") {
      toast("حجم الصور والبيانات تجاوز الحد المسموح في التخزين المحلي. يرجى تفعيل فايربيس.", false);
      throw new Error("حجم البيانات كبير جداً. حاول استخدام صور أصغر حجمًا.");
    } else {
      throw e;
    }
  }
}

async function loadPosts() {
  if (!state.db) {
    loadLocalPosts();
    render();
    return;
  }
  try {
    const snap = await getDocs(collection(state.db, "posts"));
    const remote = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => p.type !== "tool");
    state.posts = remote.length ? remote : [...DEMO_POSTS];
  } catch (err) {
    console.error("تعذر تحميل المنشورات من Firestore", err);
    state.posts = [...DEMO_POSTS];
    toast("تعذر تحميل المنشورات السحابية. تحقق من قواعد Firestore.", false);
  }
  render();
}

function postTime(p) {
  const v = p.createdAt;
  if (!v) return 0;
  return v.toDate ? v.toDate().getTime() : Number(v);
}

function filteredPosts() {
  let list = state.posts.filter((p) => {
    const okType = state.filter === "all" || p.type === state.filter;
    const q = state.search.trim().toLowerCase();
    const okSearch = !q || [p.title, p.body, p.websiteUrl].join(" ").toLowerCase().includes(q);
    return okType && okSearch;
  });
  if (state.sort === "oldest") list.sort((a, b) => postTime(a) - postTime(b));
  else if (state.sort === "views") list.sort((a, b) => (b.views || 0) - (a.views || 0));
  else list.sort((a, b) => postTime(b) - postTime(a));
  return list;
}

function updateStats() {
  const all = state.posts;
  $("#countAll").textContent = all.length;
  $("#countNews").textContent = all.filter((p) => p.type === "news").length;
  $("#countSites").textContent = all.filter((p) => p.type === "website").length;
  $("#countFiles").textContent = all.filter((p) => p.type === "file").length;
}

const typeSvgIcons = {
  file: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-left:4px"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
  website: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-left:4px"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10A15.3 15.3 0 0112 2z"/></svg>`,
  news: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px;margin-left:4px"><path d="M4 22h16a2 2 0 002-2V4a2 2 0 00-2-2H8a2 2 0 00-2 2v16a2 2 0 01-2 2zm0 0a2 2 0 01-2-2v-9c0-1.1.9-2 2-2h2"/></svg>`,
};

function cardHtml(p, extraClass = "") {
  return `
    <article class="card ${extraClass}" data-id="${p.id}">
      <div class="card-media"><img src="${p.imageUrl || placeholder(p.title)}" alt="${escapeHtml(p.title)}" /></div>
      <div class="card-body">
        <span class="tag">${typeSvgIcons[p.type] || ""}${typeLabels[p.type] || p.type}${p.featured ? " • مميز" : ""}</span>
        <h3>${escapeHtml(p.title)}</h3>
        <p>${escapeHtml((p.body || "").slice(0, 110))}${(p.body || "").length > 110 ? "…" : ""}</p>
        <div class="meta"><span>${p.views || 0} مشاهدة</span></div>
        <button class="liquid-btn small" type="button">${typeActions[p.type] || "عرض"}</button>
      </div>
    </article>`;
}

function render() {
  updateStats();
  const grid = $("#postsGrid");
  const list = filteredPosts();
  if (!list.length) {
    grid.innerHTML = `<div class="empty">لا نتائج حالياً. جرّب بحثاً آخر أو غيّر التصفية.${isAdmin() ? " يمكنك نشر أول محتوى من زر النشر." : ""}</div>`;
    return;
  }
  grid.innerHTML = list
    .map((p) => cardHtml(p, p.id === state.lastCreatedId ? "card-enter" : ""))
    .join("");
  grid.querySelectorAll(".card").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.target.closest(".liquid-btn")) e.stopPropagation();
      openPost(card.dataset.id);
    });
    bindCardTilt(card);
  });
  $$(".liquid-btn").forEach(bindTilt);
}

function placeholder(title = "Tech") {
  return `https://placehold.co/1200x700/111214/e8eaee.jpg?text=${encodeURIComponent((title || "Tech").slice(0, 18))}`;
}

function formatDate(value) {
  if (!value) return "الآن";
  const date = value.toDate ? value.toDate() : new Date(value);
  if (Number.isNaN(date.getTime())) return "الآن";
  return date.toLocaleDateString("ar-DZ");
}

function escapeHtml(str = "") {
  return String(str).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

async function uploadFile(file, folder) {
  if (!file) return "";
  if (!state.storage) return fileToDataUrl(file);
  const storageRef = ref(state.storage, `posts/${folder}/${Date.now()}-${file.name}`);
  await uploadBytes(storageRef, file);
  return getDownloadURL(storageRef);
}

function fileToDataUrl(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(file);
  });
}

function selectedType() {
  return $("#typeInput")?.value || "file";
}

function setType(type) {
  if (!typeLabels[type]) return;
  const input = $("#typeInput");
  if (input) input.value = type;
  const webField = $("#websiteField");
  const fileField = $("#fileField");
  if (webField) webField.classList.toggle("hidden", type !== "website");
  if (fileField) fileField.classList.toggle("hidden", type !== "file");
  $$(".type-card").forEach((card) => {
    card.classList.toggle("selected", card.dataset.type === type);
    card.setAttribute("aria-checked", String(card.dataset.type === type));
  });
  updateLivePreview();
}

function syncTypeFields() {
  setType(selectedType());
}

function updateLivePreview() {
  const type = selectedType();
  const post = {
    id: "preview",
    type,
    title: $("#pubTitle").value.trim() || "عنوان المنشور",
    body: $("#pubBody").value.trim() || "سيظهر الوصف هنا كما في البطاقة الرئيسية.",
    imageUrl: state.previewImage,
    views: 0,
    createdAt: Date.now(),
  };
  $("#liveCard").innerHTML = cardHtml(post).replace("<article", "<article style='cursor:default'");
}

async function publishPost(event) {
  event.preventDefault();
  const form = event.target;
  const fields = new FormData(form);
  const type = selectedType();
  const imageFile = state.imageFile || fields.get("image");
  const attachFile = fields.get("attachment");
  const coverUrl = String(fields.get("coverUrl") || "").trim();
  const payload = {
    title: String(fields.get("title") || "").trim(),
    body: String(fields.get("body") || "").trim(),
    type,
    websiteUrl: type === "website" ? String(fields.get("websiteUrl") || "").trim() : "",
    featured: fields.get("featured") === "on",
    fileName: attachFile instanceof File && attachFile.size ? attachFile.name : "",
    fileUrl: type === "file" ? String(fields.get("fileLink") || "").trim() : "",
    views: 0,
    createdAt: state.db && isAdmin() ? serverTimestamp() : Date.now(),
    authorEmail: state.user?.email || ADMIN_EMAIL,
  };
  if (!payload.title || !payload.body) return toast("العنوان والنص مطلوبان", false);
  if (type === "website" && !payload.websiteUrl) return toast("أدخل رابط الموقع", false);
  if (coverUrl && !isValidHttpUrl(coverUrl)) return toast("أدخل رابطاً صالحاً لصورة الغلاف", false);

  const status = $("#publishStatus");
  if (status) {
    status.classList.remove("hidden");
    status.innerHTML = `<div class="loader"></div><p>جارٍ حفظ ونشر المحتوى...</p>`;
  }
  $("#publishSubmit").disabled = true;
  try {
    payload.imageUrl = imageFile instanceof File && imageFile.size ? await uploadFile(imageFile, "covers") : coverUrl;
    if (attachFile instanceof File && attachFile.size) payload.fileUrl = await uploadFile(attachFile, "files");

    if (state.db && isAdmin()) {
      const refDoc = await addDoc(collection(state.db, "posts"), payload);
      state.lastCreatedId = refDoc.id;
      state.posts = [
        { ...payload, id: refDoc.id, createdAt: Date.now() },
        ...state.posts.filter((post) => !post.demo),
      ];
      toast("تم النشر السحابي بنجاح!");
    } else {
      payload.id = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).substring(2);
      state.lastCreatedId = payload.id;
      const previousPosts = state.posts;
      state.posts = [payload, ...previousPosts];
      try {
        saveLocalPosts();
      } catch (error) {
        state.posts = previousPosts;
        throw error;
      }
    }

    state.filter = "all";
    state.search = "";
    $$("#filterChips .chip").forEach((c) => c.classList.toggle("active", c.dataset.filter === "all"));
    if ($("#search")) $("#search").value = "";
    render();

    if (status) status.innerHTML = `<div class="success-check">✓</div><p>تم النشر بنجاح</p>`;
    toast("ظهر المنشور الجديد في الرئيسية!");

    setTimeout(() => {
      closeModal("#publishModal");
      if (status) status.classList.add("hidden");
      form.reset();
      state.imageFile = null;
      state.previewImage = "";
      $("#dropPreview")?.classList.add("hidden");
      $("#dropCopy")?.classList.remove("hidden");
      setType("file");
    }, 800);
  } catch (err) {
    toast(err.message || "فشل النشر", false);
    if (status) status.classList.add("hidden");
  } finally {
    $("#publishSubmit").disabled = false;
  }
}

async function openPost(id) {
  const post = state.posts.find((p) => p.id === id);
  if (!post) return;
  bumpViews(post);
  const action =
    post.type === "website" && post.websiteUrl
      ? `<a class="liquid-btn" href="${escapeHtml(post.websiteUrl)}" target="_blank" rel="noopener">زيارة الموقع</a>`
      : post.type === "file" && post.fileUrl
        ? `<a class="liquid-btn" href="${post.fileUrl}" target="_blank" rel="noopener" download="${escapeHtml(post.fileName || "file")}">تحميل / عرض الملف</a>`
        : "";
  $("#postContent").innerHTML = `
    <img class="post-hero" src="${post.imageUrl || placeholder(post.title)}" alt="" />
    <span class="tag">${typeLabels[post.type] || post.type}</span>
    <h2>${escapeHtml(post.title)}</h2>
    <p class="lead" style="text-align:right;margin:10px 0 16px">${escapeHtml(post.body)}</p>
    ${action}
    <form id="commentForm" class="form-grid" style="margin-top:18px">
      <label>تعليق يصل للناشر فقط</label>
      <textarea name="text" rows="3" maxlength="1500" required placeholder="سؤال أو ملاحظة..."></textarea>
      <button class="liquid-btn" type="submit">إرسال</button>
    </form>
    <div id="adminComments"></div>
    ${isAdmin() && !post.demo ? `<button class="liquid-btn ghost small" id="deletePost" type="button">حذف المنشور</button>` : ""}
  `;
  $("#postModal").classList.add("show");
  $$("#postModal .liquid-btn").forEach(bindTilt);
  $("#commentForm").addEventListener("submit", (e) => sendComment(e, post.id));
  $("#deletePost")?.addEventListener("click", () => deletePost(post.id));
  if (isAdmin()) await renderComments(post.id);
}

async function bumpViews(post) {
  post.views = (post.views || 0) + 1;
  if (state.db && !post.demo) {
    try { await updateDoc(doc(state.db, "posts", post.id), { views: increment(1) }); } catch { /* ignore */ }
  } else if (!post.demo) saveLocalPosts();
  updateStats();
}

async function sendComment(event, postId) {
  event.preventDefault();
  if (!state.user) return toast("سجّل الدخول بجوجل أو كضيف للتعليق", false);
  const text = event.target.text.value.trim();
  if (!text) return;
  const comment = {
    text,
    createdAt: state.db ? serverTimestamp() : Date.now(),
    authorUid: state.user.uid,
    authorLabel: state.user.isAnonymous ? "ضيف" : state.user.email || state.user.displayName,
  };
  try {
    if (state.db && !String(postId).startsWith("demo-")) {
      await addDoc(collection(state.db, "posts", postId, "comments"), comment);
    } else {
      const all = JSON.parse(localStorage.getItem("tech_comments") || "{}");
      all[postId] = all[postId] || [];
      all[postId].unshift({ ...comment, id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).substring(2) });
      localStorage.setItem("tech_comments", JSON.stringify(all));
    }
    event.target.reset();
    toast("وصل تعليقك للناشر فقط");
    if (isAdmin()) await renderComments(postId);
  } catch (err) {
    toast(err.message || "تعذر إرسال التعليق", false);
  }
}

async function renderComments(postId) {
  const wrap = $("#adminComments");
  if (!wrap) return;
  let comments = [];
  if (state.db && !String(postId).startsWith("demo-")) {
    const snap = await getDocs(query(collection(state.db, "posts", postId, "comments"), orderBy("createdAt", "desc")));
    comments = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } else {
    comments = JSON.parse(localStorage.getItem("tech_comments") || "{}")[postId] || [];
  }
  wrap.innerHTML = `<div class="comments"><strong>صندوق التعليقات (لك وحدك)</strong>${
    comments.length
      ? comments.map((c) => `<div class="comment"><b>${escapeHtml(c.authorLabel || "مستخدم")}</b><br>${escapeHtml(c.text)}<div class="meta">${formatDate(c.createdAt)}</div></div>`).join("")
      : "<p class='empty'>لا تعليقات بعد</p>"
  }</div>`;
}

async function loadInboxCount() {
  const badge = $("#inboxCount");
  if (!isAdmin()) return badge.classList.remove("show");
  let count = 0;
  if (state.db) {
    for (const post of state.posts.filter((p) => !p.demo)) {
      const snap = await getDocs(collection(state.db, "posts", post.id, "comments"));
      count += snap.size;
    }
  }
  const local = JSON.parse(localStorage.getItem("tech_comments") || "{}");
  count += Object.values(local).reduce((n, arr) => n + arr.length, 0);
  badge.textContent = String(count);
  badge.classList.toggle("show", count > 0);
}

async function openInbox() {
  if (!isAdmin()) return;
  const list = [];
  if (state.db) {
    for (const post of state.posts.filter((p) => !p.demo)) {
      const snap = await getDocs(query(collection(state.db, "posts", post.id, "comments"), orderBy("createdAt", "desc")));
      snap.forEach((d) => list.push({ postTitle: post.title, ...d.data() }));
    }
  }
  const all = JSON.parse(localStorage.getItem("tech_comments") || "{}");
  for (const post of state.posts) {
    (all[post.id] || []).forEach((c) => list.push({ postTitle: post.title, ...c }));
  }
  $("#inboxContent").innerHTML = list.length
    ? list.map((c) => `<div class="comment"><b>${escapeHtml(c.authorLabel || "مستخدم")}</b> على «${escapeHtml(c.postTitle)}»<br>${escapeHtml(c.text)}</div>`).join("")
    : "<p class='empty'>لا توجد رسائل</p>";
  $("#inboxModal").classList.add("show");
}

async function deletePost(id) {
  if (!isAdmin()) return;
  if (!confirm("حذف هذا المنشور؟")) return;
  if (state.db && !String(id).startsWith("demo-")) await deleteDoc(doc(state.db, "posts", id));
  state.posts = state.posts.filter((p) => p.id !== id);
  saveLocalPosts();
  closeModal("#postModal");
  render();
  toast("تم الحذف");
}

function closeModal(sel) {
  $(sel).classList.remove("show");
}

function bindTilt(btn) {
  if (btn.dataset.tiltBound) return;
  btn.dataset.tiltBound = "1";
  btn.addEventListener("mousemove", (e) => {
    const r = btn.getBoundingClientRect();
    const s = state.settings.tiltStrength / 100;
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    btn.style.setProperty("--tilt-x", ((0.5 - py) * 12 * s).toFixed(2) + "deg");
    btn.style.setProperty("--tilt-y", ((px - 0.5) * 14 * s).toFixed(2) + "deg");
  });
  btn.addEventListener("mouseleave", () => {
    btn.style.setProperty("--tilt-x", "0deg");
    btn.style.setProperty("--tilt-y", "0deg");
  });
  btn.addEventListener("click", (e) => {
    const r = btn.getBoundingClientRect();
    const ripple = document.createElement("span");
    ripple.className = "ripple";
    const size = Math.max(r.width, r.height);
    ripple.style.width = ripple.style.height = size + "px";
    ripple.style.left = e.clientX - r.left - size / 2 + "px";
    ripple.style.top = e.clientY - r.top - size / 2 + "px";
    btn.appendChild(ripple);
    btn.classList.add("is-pressed");
    setTimeout(() => btn.classList.remove("is-pressed"), 180);
    ripple.addEventListener("animationend", () => ripple.remove());
  });
}

function bindCardTilt(card) {
  card.addEventListener("mousemove", (e) => {
    const r = card.getBoundingClientRect();
    const s = state.settings.tiltStrength / 100;
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    card.style.setProperty("--card-tilt-x", ((0.5 - py) * 10 * s).toFixed(2) + "deg");
    card.style.setProperty("--card-tilt-y", ((px - 0.5) * 10 * s).toFixed(2) + "deg");
    card.style.setProperty("--mouse-x", `${e.clientX - r.left}px`);
    card.style.setProperty("--mouse-y", `${e.clientY - r.top}px`);
  });
  card.addEventListener("mouseleave", () => {
    card.style.setProperty("--card-tilt-x", "0deg");
    card.style.setProperty("--card-tilt-y", "0deg");
  });
}

function initCursor() {
  const glow = $("#glow");
  const core = $("#core");
  const root = document.documentElement;
  let tx = innerWidth / 2;
  let ty = innerHeight / 2;
  let gx = tx;
  let gy = ty;
  window.addEventListener("mousemove", (e) => {
    tx = e.clientX;
    ty = e.clientY;
    if (core) {
      core.style.left = `${tx}px`;
      core.style.top = `${ty}px`;
    }
  }, { passive: true });
  (function loop() {
    gx += (tx - gx) * 0.13;
    gy += (ty - gy) * 0.13;
    glow.style.transform = `translate3d(${gx}px, ${gy}px, 0) translate(-50%, -50%)`;
    root.style.setProperty("--cursor-x", `${gx}px`);
    root.style.setProperty("--cursor-y", `${gy}px`);
    requestAnimationFrame(loop);
  })();
  const sel = "button, a, input, select, textarea, .card, .chip, .type-card, .dropzone";
  document.addEventListener("mouseover", (e) => {
    if (e.target.closest(sel)) glow.classList.add("hover-target");
  });
  document.addEventListener("mouseout", (e) => {
    if (e.target.closest(sel)) glow.classList.remove("hover-target");
  });
}

function initVideoReveal() {
  $$(".stage").forEach((el) => {
    el.addEventListener("mouseenter", () => document.body.classList.add("video-awake"));
    el.addEventListener("mouseleave", () => document.body.classList.remove("video-awake"));
  });
}

function initDropzone() {
  const zone = $("#dropzone");
  const input = $("#pubImage");
  const browseBtn = $("#browseImageBtn");
  const imageUrlInput = $("#pubImageUrl");

  const openPicker = (e) => {
    e?.stopPropagation();
    input?.click();
  };

  zone?.addEventListener("click", (e) => {
    if (e.target.closest("#clearImage")) return;
    openPicker(e);
  });

  browseBtn?.addEventListener("click", (e) => {
    openPicker(e);
  });

  zone?.addEventListener("dragover", (e) => {
    e.preventDefault();
    zone.classList.add("drag");
  });
  zone?.addEventListener("dragleave", () => zone.classList.remove("drag"));
  zone?.addEventListener("drop", (e) => {
    e.preventDefault();
    zone.classList.remove("drag");
    const file = e.dataTransfer?.files?.[0];
    if (file) setImageFile(file);
  });

  input?.addEventListener("change", () => {
    if (input.files?.[0]) setImageFile(input.files[0]);
  });

  imageUrlInput?.addEventListener("input", () => {
    const url = imageUrlInput.value.trim();
    if (!url) return;
    if (isValidHttpUrl(url)) setImageUrl(url);
  });

  $("#clearImage")?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (input) input.value = "";
    if (imageUrlInput) imageUrlInput.value = "";
    state.imageFile = null;
    state.previewImage = "";
    $("#dropPreview")?.classList.add("hidden");
    $("#dropCopy")?.classList.remove("hidden");
    updateLivePreview();
  });
}

async function setImageFile(file) {
  if (!file.type.startsWith("image/")) {
    toast("اختر ملف صورة صالحاً", false);
    return;
  }
  state.imageFile = file;
  if ($("#pubImageUrl")) $("#pubImageUrl").value = "";
  state.previewImage = await fileToDataUrl(file);
  const imgEl = $("#dropImg");
  if (imgEl) imgEl.src = state.previewImage;
  $("#dropPreview")?.classList.remove("hidden");
  $("#dropCopy")?.classList.add("hidden");
  updateLivePreview();
}

function setImageUrl(url) {
  state.imageFile = null;
  const input = $("#pubImage");
  if (input) input.value = "";
  state.previewImage = url;
  const imgEl = $("#dropImg");
  if (imgEl) imgEl.src = url;
  $("#dropPreview")?.classList.remove("hidden");
  $("#dropCopy")?.classList.add("hidden");
  updateLivePreview();
}

function isValidHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function initCustomizationPanel() {
  applySettings();
  syncSettingsUi();
  $("#customBtn").addEventListener("click", () => {
    syncSettingsUi();
    $("#customModal").classList.add("show");
  });
  $("#closeCustom").addEventListener("click", () => {
    saveSettings();
    closeModal("#customModal");
    toast("تم حفظ التخصيص");
  });
  $("#closeCustomHeader").addEventListener("click", () => closeModal("#customModal"));
  const bindRange = (id, key, valId, suffix, num = true) => {
    $(id).addEventListener("input", (e) => {
      state.settings[key] = num ? Number(e.target.value) : e.target.value;
      $(valId).textContent = `${e.target.value}${suffix}`;
      applySettings();
    });
  };
  bindRange("#spotlightSizeInput", "spotlightSize", "#spotlightSizeVal", "px");
  bindRange("#spotlightClarityInput", "spotlightClarity", "#spotlightClarityVal", "%");
  bindRange("#tiltStrengthInput", "tiltStrength", "#tiltStrengthVal", "%");
  bindRange("#bgOpacityInput", "bgOpacity", "#bgOpacityVal", "%");
  $("#cursorPulseToggle").addEventListener("change", (e) => {
    state.settings.cursorPulse = e.target.checked;
    applySettings();
  });
  $("#gridGrainToggle").addEventListener("change", (e) => {
    state.settings.gridGrain = e.target.checked;
    applySettings();
  });
  $("#resetCustomBtn").addEventListener("click", () => {
    state.settings = { ...defaultCustomSettings };
    saveSettings();
    applySettings();
    syncSettingsUi();
    toast("عادت الإعدادات للافتراضي");
  });
}

function initScrollChrome() {
  const bar = $("#scrollProgress");
  const topBtn = $("#toTop");
  window.addEventListener("scroll", () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.width = `${h > 0 ? (scrollY / h) * 100 : 0}%`;
    topBtn.classList.toggle("show", scrollY > 420);
  }, { passive: true });
  topBtn.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
}

function initUi() {
  initCursor();
  initVideoReveal();
  initCustomizationPanel();
  initDropzone();
  initScrollChrome();
  $$(".liquid-btn").forEach(bindTilt);
  $$(".type-card").forEach(bindCardTilt);
  $("#loginGoogle").addEventListener("click", loginGoogle);
  $("#loginGuest").addEventListener("click", loginGuest);
  $("#logoutBtn").addEventListener("click", logout);
  $("#publishBtn").addEventListener("click", () => {
    const modal = $("#publishModal");
    if (modal) {
      modal.classList.add("show");
      syncTypeFields();
    }
  });
  $("#inboxBtn").addEventListener("click", openInbox);
  $("#closePublish").addEventListener("click", () => closeModal("#publishModal"));
  $("#closePost").addEventListener("click", () => closeModal("#postModal"));
  $("#closeInbox").addEventListener("click", () => closeModal("#inboxModal"));
  $("#publishForm").addEventListener("submit", publishPost);
  $("#search").addEventListener("input", (e) => {
    state.search = e.target.value;
    render();
  });
  $("#sort").addEventListener("change", (e) => {
    state.sort = e.target.value;
    render();
  });
  $("#filterChips").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-filter]");
    if (!btn) return;
    state.filter = btn.dataset.filter;
    $$("#filterChips .chip").forEach((c) => c.classList.toggle("active", c === btn));
    render();
  });
  $("#typeCards").addEventListener("click", (e) => {
    const card = e.target.closest(".type-card");
    if (card) setType(card.dataset.type);
  });
  $("#typeCards").addEventListener("keydown", (e) => {
    const card = e.target.closest(".type-card");
    if (card && ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
      e.preventDefault();
      const cards = $$("#typeCards .type-card");
      const direction = ["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 1;
      const next = cards[(cards.indexOf(card) + direction + cards.length) % cards.length];
      next.focus();
      setType(next.dataset.type);
    }
  });
  $$(".overlay").forEach((ov) => {
    ov.addEventListener("click", (e) => {
      if (e.target === ov) ov.classList.remove("show");
    });
  });
  $("#pubTitle").addEventListener("input", updateLivePreview);
  $("#pubBody").addEventListener("input", updateLivePreview);
  document.querySelector(".bg-video")?.play().catch(() => {});
  syncTypeFields();
}

window.openPublishModal = function () {
  const modal = $("#publishModal");
  if (modal) {
    modal.classList.add("show");
    syncTypeFields();
  }
};
window.closeModal = closeModal;
window.syncTypeFields = syncTypeFields;

initUi();
initFirebase();
