(async () => {
  const screen = document.getElementById('authScreen');
  const landing = document.getElementById('authLanding');
  const panel = document.getElementById('authPanel');
  const title = document.getElementById('authTitle');
  const landingButtons = [...landing.querySelectorAll('[data-open-auth]')];
  const dashboard = document.querySelector('.app');
  const mobileNav = document.getElementById('mobileNav');
  const form = document.getElementById('authForm');
  const emailInput = document.getElementById('authEmail');
  const passwordInput = document.getElementById('authPassword');
  const message = document.getElementById('authMessage');
  const submit = document.getElementById('authSubmit');
  const reset = document.getElementById('authReset');
  const resend = document.getElementById('authResend');
  const checkEmail = document.getElementById('authCheck');
  const tabs = [...document.querySelectorAll('[data-auth-mode]')];
  let mode = 'login';
  let unverifiedUser = null;
  const say = (text, error = false) => { message.textContent = text; message.classList.toggle('error', error); };
  const announceAuthState = (authenticated) => {
    dashboard.inert = mobileNav.inert = !authenticated;
    window.absurdAuthenticated = authenticated;
    window.absurdAuthChecked = true;
    window.dispatchEvent(new Event('absurd:auth-checked'));
  };
  const errors = {
    'auth/email-already-in-use': 'Этот email уже зарегистрирован. Войди в аккаунт.',
    'auth/invalid-email': 'Проверь адрес электронной почты.',
    'auth/weak-password': 'Пароль должен содержать не менее 6 символов.',
    'auth/invalid-credential': 'Неверный email или пароль.',
    'auth/user-not-found': 'Аккаунт с таким email не найден.',
    'auth/too-many-requests': 'Слишком много попыток. Подожди и попробуй позже.',
    'auth/network-request-failed': 'Нет соединения. Проверь интернет.',
    'auth/operation-not-allowed': 'В Firebase не включён вход по email и паролю.',
    'auth/unauthorized-domain': 'Домен сайта не добавлен в разрешённые домены Firebase.',
    'auth/configuration-not-found': 'Firebase Authentication ещё не настроен для этого проекта.',
    'auth/app-not-authorized': 'Домен сайта не разрешён в настройках Firebase.',
    'auth/api-key-not-valid': 'Firebase отклонил ключ приложения. Проверь конфигурацию проекта.',
    'auth/invalid-api-key': 'Firebase отклонил ключ приложения. Проверь конфигурацию проекта.',
  };
  const setMode = (next) => {
    mode = next;
    tabs.forEach(button => button.classList.toggle('active', button.dataset.authMode === mode));
    title.textContent = mode === 'signup' ? 'Регистрация' : 'Вход';
    submit.textContent = mode === 'signup' ? 'Создать аккаунт' : 'Войти';
    reset.hidden = mode !== 'login';
    passwordInput.autocomplete = mode === 'signup' ? 'new-password' : 'current-password';
    say(mode === 'signup' ? 'После регистрации подтверди почту по ссылке из письма.' : '');
  };
  const showAuthPanel = () => {
    landing.hidden = true;
    panel.hidden = false;
    screen.scrollTop = 0;
  };
  landingButtons.forEach(button => button.addEventListener('click', () => {
    setMode(button.dataset.openAuth);
    showAuthPanel();
    if (!form.hidden) emailInput.focus();
  }));
  document.getElementById('authBack').addEventListener('click', () => {
    panel.hidden = true;
    landing.hidden = false;
    passwordInput.value = '';
    screen.scrollTop = 0;
    landingButtons.find(button => button.dataset.openAuth === mode)?.focus();
  });
  tabs.forEach(button => button.addEventListener('click', () => setMode(button.dataset.authMode)));
  setMode('login');

  const offlineIdentity = 'absurd-offline-account';
  const cacheRead = key => {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  };
  const cacheWrite = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  };
  const cacheRemove = key => {
    try { localStorage.removeItem(key); } catch {}
  };
  const clearOfflineCopy = uid => {
    for (const prefix of ['absurd-cloud-cache:', 'absurd-polytech-link:', 'absurd-polytech-data:']) {
      cacheRemove(prefix + uid);
    }
    cacheRemove('absurd-cloud-cache:' + uid + ':time');
    if (cacheRead(offlineIdentity)?.uid === uid) cacheRemove(offlineIdentity);
    if (typeof caches !== 'undefined') caches.delete('absurd-push-history:' + uid).catch(() => {});
  };
  const decodePolytex = snapshot => {
    const rows = JSON.parse(snapshot);
    if (!Array.isArray(rows)) throw new Error('Unexpected PolytexBot snapshot');
    const schedule = rows.find(row => row?.key === '$ruz-schedule' && row.kind === 'ruz-schedule');
    const weeks = Object.values(schedule?.weeks || {});
    const gradeSnapshot = rows.find(row => row?.key === '$sdo-grades');
    const grades = gradeSnapshot?.recordbook && typeof gradeSnapshot.recordbook === 'object'
      ? {...(gradeSnapshot.portals || {}), $recordbook:gradeSnapshot.recordbook}
      : gradeSnapshot?.portals ?? null;
    const deadlines = rows.filter(row => row?.key !== '$ruz-schedule' && row?.key !== '$sdo-grades');
    return [deadlines, weeks.flatMap(week => Array.isArray(week) ? week : []), grades, typeof schedule?.groupName === "string" ? schedule.groupName : ""];
  };
  const centralUid = '9vWAFebDZmQIlMxnR3jcgVRytaU2';
  if (!navigator.onLine || document.documentElement.hasAttribute('data-offline-shell')) {
    const account = cacheRead(offlineIdentity);
    const key = typeof account?.uid === 'string' && 'absurd-cloud-cache:' + account.uid;
    const state = key && cacheRead(key);
    if (state && typeof state === 'object' && !Array.isArray(state)) {
      window.absurdOfflineSession = true;
      window.absurdState = {
        accountUid: () => account.uid,
        readCached: () => ({ exists: true, state, cached: true, savedAt: cacheRead(key + ':time') }),
      };
      window.absurdPolytech = {
        centralUid,
        watchLinks(onChange) {
          onChange(cacheRead('absurd-polytech-link:' + account.uid) || '');
          return () => {};
        },
        watchSnapshot(botUid, onChange, onError) {
          const copy = cacheRead('absurd-polytech-data:' + account.uid);
          try {
            if (copy?.botUid === botUid) {
              const [deadlines, lessons, grades, group] = decodePolytex(copy.snapshot);
              onChange(deadlines, lessons, grades, true, copy.savedAt, group);
            }
            else onChange([], [], null, false);
          } catch { onError(); }
          return () => {};
        },
      };
      document.getElementById('accountLabel').textContent = account.email || 'Мой аккаунт';
      document.getElementById('accountEmail').textContent = account.email || '';
      screen.hidden = true;
      announceAuthState(true);
      window.addEventListener('online', () => location.reload(), { once: true });
      window.addEventListener('storage', event => {
        if (event.key === offlineIdentity && cacheRead(offlineIdentity)?.uid !== account.uid) location.reload();
      });
      return;
    }
    screen.hidden = false;
    showAuthPanel();
    form.hidden = true;
    title.textContent = 'Нет подключения';
    document.getElementById('authTabs').hidden = true;
    panel.querySelector('[data-google-signin]').hidden = true;
    say('Нет подключения к интернету. Открой Absurd с интернетом и дождись загрузки данных на этом устройстве.', true);
    announceAuthState(false);
    window.addEventListener('online', () => location.reload(), { once: true });
    return;
  }

  try {
    if (!window.firebase) throw new Error('Firebase SDK не загрузился.');
    // Replace these public web-app values with the Firebase config from the user's project.
// Firebase Web API keys identify the project; authorization is enforced by verified ID tokens.
const firebaseConfig = {
  apiKey: "AIzaSyDDw5f87RqQXO3BazKn6LFn31ZNsCkVpmI",
  authDomain: "absurd-146c4.firebaseapp.com",
  projectId: "absurd-146c4",
  appId: "1:231234026285:web:1ba9d1a779600dc5b4f1a4",
  messagingSenderId: "231234026285",
};

    const config = firebaseConfig;
    if (!config.apiKey || config.apiKey.endsWith('_REQUIRED') || !config.projectId || config.projectId.endsWith('_REQUIRED')) {
      throw new Error('Сервис регистрации ещё не настроен.');
    }
    firebase.initializeApp(config);
    // App Check is initially monitored, not enforced. Keep existing access rules.
    try {
      firebase.appCheck().activate(
        new firebase.appCheck.ReCaptchaEnterpriseProvider('6LeviTguAAAAAOfBLDpzXDc9EnZuYZV_MhwnsmQQ'),
        true
      );
    } catch {
      console.warn('App Check initialization unavailable.');
    }
    let firestoreLoad;
    function loadFirestore() {
      if (typeof firebase.firestore === 'function') return Promise.resolve();
      if (firestoreLoad) return firestoreLoad;
      firestoreLoad = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = './vendor/firebase-firestore-compat.js?v=13.3.0';
        script.async = true;
        const timer = setTimeout(() => finish(new Error('Не загрузился модуль данных. Обнови страницу.')), 15000);
        function finish(error) {
          clearTimeout(timer);
          script.onload = script.onerror = null;
          if (error) { script.remove(); reject(error); }
          else resolve();
        }
        script.onload = () => finish(typeof firebase.firestore === 'function' ? null : new Error('Не загрузился модуль данных. Обнови страницу.'));
        script.onerror = () => finish(new Error('Не загрузился модуль данных. Обнови страницу.'));
        document.head.appendChild(script);
      }).catch(error => { firestoreLoad = null; throw error; });
      return firestoreLoad;
    }
    const auth = firebase.auth();
    auth.languageCode = 'ru';
    const persistSignIn = () => auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
    const CENTRAL_BOT_UID = centralUid;
