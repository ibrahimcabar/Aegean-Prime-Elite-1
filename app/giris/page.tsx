"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@supabase/supabase-js";
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
} from "lucide-react";

import GlobalGlobe from "../components/GlobalGlobe";
import "./giris.css";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

const translations = {
  tr: {
    back: "Ana Sayfaya Dön",
    slogan: "Sınırların Ötesinde.",
    description: "Yerel Portföy. Global Fırsatlar.",
    portal: "Global Partner Portalı",
    welcome: "Uluslararası gayrimenkul ağınıza hoş geldiniz.",
    register: "Hesap Oluştur",
    registerDescription: "Velora iş ortakları ağına katılın.",
    email: "E-posta adresi",
    emailPlaceholder: "E-posta adresinizi girin",
    password: "Şifre",
    passwordPlaceholder: "Şifrenizi girin",
    forgot: "Şifremi unuttum / Şifre belirle",
    login: "Giriş Yap",
    waiting: "Lütfen bekleyin...",
    newAccount: "Henüz hesabınız yok mu? Hesap Oluştur",
    existingAccount: "Zaten hesabınız var mı? Giriş Yap",
    secure: "Güvenli Partner Portalı",
    created: "Hesabınız başarıyla oluşturuldu!",
    confirm: "Hesabınızı doğrulamak için e-postanızı kontrol edin.",
    signedIn: "Giriş başarılı!",
    connectionError: "Bağlantı yapılandırılamadı.",
    userError: "Kullanıcı doğrulanamadı.",
    adminError: "Yönetici yetkisi kontrol edilemedi.",
    sessionError: "Oturum doğrulanamadı.",
    activationError: "Hesap kontrolü yapılamadı.",
    error: "İşlem tamamlanamadı. Lütfen bilgilerinizi kontrol edin.",
    show: "Şifreyi göster",
    hide: "Şifreyi gizle",
  },
  en: {
    back: "Back to Homepage",
    slogan: "Beyond Borders.",
    description: "Local Portfolio. Global Opportunities.",
    portal: "Global Partner Portal",
    welcome: "Welcome to your international real estate network.",
    register: "Create Account",
    registerDescription: "Join the Velora partner network.",
    email: "Email address",
    emailPlaceholder: "Enter your email address",
    password: "Password",
    passwordPlaceholder: "Enter your password",
    forgot: "Forgot / Set password",
    login: "Sign In",
    waiting: "Please wait...",
    newAccount: "New here? Create an account",
    existingAccount: "Already have an account? Sign In",
    secure: "Secure Partner Portal",
    created: "Account created successfully!",
    confirm: "Please check your email to confirm your account.",
    signedIn: "Signed in successfully!",
    connectionError: "Connection is not configured.",
    userError: "User verification failed.",
    adminError: "Administrator verification failed.",
    sessionError: "Session verification failed.",
    activationError: "Account verification failed.",
    error: "Unable to complete the request. Please check your details.",
    show: "Show password",
    hide: "Hide password",
  },
  de: {
    back: "Zur Startseite",
    slogan: "Über Grenzen hinaus.",
    description: "Lokales Portfolio. Globale Chancen.",
    portal: "Globales Partnerportal",
    welcome: "Willkommen in Ihrem internationalen Immobiliennetzwerk.",
    register: "Konto erstellen",
    registerDescription: "Werden Sie Teil des Velora-Partnernetzwerks.",
    email: "E-Mail-Adresse",
    emailPlaceholder: "E-Mail-Adresse eingeben",
    password: "Passwort",
    passwordPlaceholder: "Passwort eingeben",
    forgot: "Passwort vergessen / festlegen",
    login: "Anmelden",
    waiting: "Bitte warten...",
    newAccount: "Noch kein Konto? Konto erstellen",
    existingAccount: "Bereits ein Konto? Anmelden",
    secure: "Sicheres Partnerportal",
    created: "Konto erfolgreich erstellt!",
    confirm: "Bitte bestätigen Sie Ihr Konto per E-Mail.",
    signedIn: "Erfolgreich angemeldet!",
    connectionError: "Verbindung nicht konfiguriert.",
    userError: "Benutzer konnte nicht bestätigt werden.",
    adminError: "Administratorprüfung fehlgeschlagen.",
    sessionError: "Sitzung konnte nicht bestätigt werden.",
    activationError: "Kontoprüfung fehlgeschlagen.",
    error: "Vorgang fehlgeschlagen. Bitte prüfen Sie Ihre Angaben.",
    show: "Passwort anzeigen",
    hide: "Passwort verbergen",
  },
  ru: {
    back: "На главную",
    slogan: "За пределами границ.",
    description: "Локальный портфель. Глобальные возможности.",
    portal: "Глобальный портал партнёров",
    welcome: "Добро пожаловать в международную сеть недвижимости.",
    register: "Создать аккаунт",
    registerDescription: "Присоединяйтесь к партнёрской сети Velora.",
    email: "Электронная почта",
    emailPlaceholder: "Введите электронную почту",
    password: "Пароль",
    passwordPlaceholder: "Введите пароль",
    forgot: "Забыли пароль / Установить пароль",
    login: "Войти",
    waiting: "Пожалуйста, подождите...",
    newAccount: "Нет аккаунта? Создать аккаунт",
    existingAccount: "Уже есть аккаунт? Войти",
    secure: "Защищённый портал партнёров",
    created: "Аккаунт успешно создан!",
    confirm: "Подтвердите аккаунт по электронной почте.",
    signedIn: "Вход выполнен успешно!",
    connectionError: "Подключение не настроено.",
    userError: "Не удалось подтвердить пользователя.",
    adminError: "Ошибка проверки администратора.",
    sessionError: "Ошибка проверки сеанса.",
    activationError: "Ошибка проверки аккаунта.",
    error: "Не удалось выполнить запрос. Проверьте данные.",
    show: "Показать пароль",
    hide: "Скрыть пароль",
  },
  ar: {
    back: "العودة إلى الصفحة الرئيسية",
    slogan: "ما وراء الحدود.",
    description: "محفظة محلية. فرص عالمية.",
    portal: "بوابة الشركاء العالمية",
    welcome: "مرحباً بكم في شبكتكم العقارية الدولية.",
    register: "إنشاء حساب",
    registerDescription: "انضم إلى شبكة شركاء فيلورا.",
    email: "البريد الإلكتروني",
    emailPlaceholder: "أدخل بريدك الإلكتروني",
    password: "كلمة المرور",
    passwordPlaceholder: "أدخل كلمة المرور",
    forgot: "نسيت كلمة المرور / تعيين كلمة المرور",
    login: "تسجيل الدخول",
    waiting: "يرجى الانتظار...",
    newAccount: "ليس لديك حساب؟ إنشاء حساب",
    existingAccount: "لديك حساب بالفعل؟ تسجيل الدخول",
    secure: "بوابة شركاء آمنة",
    created: "تم إنشاء الحساب بنجاح!",
    confirm: "يرجى التحقق من بريدك الإلكتروني لتأكيد الحساب.",
    signedIn: "تم تسجيل الدخول بنجاح!",
    connectionError: "لم يتم إعداد الاتصال.",
    userError: "تعذر التحقق من المستخدم.",
    adminError: "تعذر التحقق من صلاحيات المسؤول.",
    sessionError: "تعذر التحقق من الجلسة.",
    activationError: "تعذر التحقق من الحساب.",
    error: "تعذر إكمال الطلب. يرجى التحقق من بياناتك.",
    show: "إظهار كلمة المرور",
    hide: "إخفاء كلمة المرور",
  },
};

type Language = keyof typeof translations;

export default function GirisPage() {
  const [language, setLanguage] = useState<Language>("en");
  const [kayit, setKayit] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [reducedMotion, setReducedMotion] = useState(true);

  const t = translations[language];

  useEffect(() => {
    const savedLanguage = localStorage.getItem("aegean-language");

    if (
      savedLanguage &&
      Object.prototype.hasOwnProperty.call(
        translations,
        savedLanguage
      )
    ) {
      setLanguage(savedLanguage as Language);
    }

    const motionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    );

    const updateMotion = () => {
      setReducedMotion(motionQuery.matches);
    };

    updateMotion();

    motionQuery.addEventListener("change", updateMotion);

    return () => {
      motionQuery.removeEventListener("change", updateMotion);
    };
  }, []);

  function changeLanguage(value: Language) {
    setLanguage(value);
    localStorage.setItem("aegean-language", value);
    setMessage("");
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!url || !key) {
      setMessage(t.connectionError);
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient(url, key);

      if (kayit) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin + "/giris",
          },
        });

        if (error) throw error;

        setMessage(
          data.session ? t.created : t.confirm
        );

        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setMessage(t.userError);
        return;
      }

      const { data: admin, error: adminError } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (adminError) {
        setMessage(t.adminError);
        return;
      }

      if (admin) {
        window.location.href = "/admin";
        return;
      }

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError || !session?.access_token) {
        setMessage(t.sessionError);
        return;
      }

      const activationResponse = await fetch(
        "/api/activate-partner",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        }
      );

      const activationResult = await activationResponse.json();

      if (!activationResponse.ok) {
        setMessage(
          activationResult.error || t.activationError
        );
        return;
      }

      setMessage(t.signedIn);

      window.location.href = "/panel";
    } catch (err) {
      console.error("Velora authentication error:", err);
      setMessage(t.error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      className="velora-login"
      lang={language}
      dir={language === "ar" ? "rtl" : "ltr"}
    >
      <header className="velora-login-header">
        <a
          href={`/${language}`}
          className="velora-login-back"
        >
          <ArrowLeft size={17} />
          {t.back}
        </a>

        <select
          aria-label="Select language"
          className="velora-login-language"
          value={language}
          disabled={loading}
          onChange={(e) =>
            changeLanguage(e.target.value as Language)
          }
        >
          <option value="en">🇬🇧 English</option>
          <option value="tr">🇹🇷 Türkçe</option>
          <option value="de">🇩🇪 Deutsch</option>
          <option value="ru">🇷🇺 Русский</option>
          <option value="ar">🇸🇦 العربية</option>
        </select>
      </header>

      <div className="velora-login-layout">

        <section className="velora-login-visual">

          <img
            src="/velora-logo.png"
            alt="Velora Prime Elite"
            className="velora-login-logo"
          />

          <div
            className="velora-login-globe"
            aria-hidden="true"
          >
            {!reducedMotion ? (
              <GlobalGlobe />
            ) : (
              <svg
                viewBox="0 0 200 200"
                style={{
                  width: "100%",
                  height: "100%",
                }}
              >
                <g
                  fill="none"
                  stroke="#b99a60"
                  strokeWidth="1"
                >
                  <circle cx="100" cy="100" r="82" />
                  <ellipse
                    cx="100"
                    cy="100"
                    rx="35"
                    ry="82"
                  />
                  <ellipse
                    cx="100"
                    cy="100"
                    rx="65"
                    ry="82"
                  />
                  <ellipse
                    cx="100"
                    cy="100"
                    rx="82"
                    ry="35"
                  />
                  <ellipse
                    cx="100"
                    cy="100"
                    rx="82"
                    ry="65"
                  />
                </g>
              </svg>
            )}
          </div>

          <h1>{t.slogan}</h1>

          <p>{t.description}</p>

          <div
            style={{
              color: "#b99a60",
              fontSize: 10,
              letterSpacing: 3,
              marginTop: 20,
            }}
          >
            INTERNATIONAL REAL ESTATE NETWORK
          </div>

        </section>

        <section className="velora-login-card">

          <div className="velora-login-emblem">
            <ShieldCheck size={30} />
          </div>

          <h2>{kayit ? t.register : t.portal}</h2>

          <p className="velora-login-subtitle">
            {kayit ? t.registerDescription : t.welcome}
          </p>

          <form onSubmit={handleSubmit}>

            <label
              htmlFor="velora-email"
              className="velora-login-label"
            >
              {t.email}
            </label>

            <div className="velora-login-field">
              <Mail size={19} />

              <input
                id="velora-email"
                type="email"
                placeholder={t.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                disabled={loading}
                required
              />
            </div>

            <label
              htmlFor="velora-password"
              className="velora-login-label"
            >
              {t.password}
            </label>

            <div className="velora-login-field">
              <LockKeyhole size={19} />

              <input
                id="velora-password"
                type={showPassword ? "text" : "password"}
                placeholder={t.passwordPlaceholder}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={
                  kayit ? "new-password" : "current-password"
                }
                minLength={12}
                disabled={loading}
                required
              />

              <button
                type="button"
                className="velora-login-eye"
                aria-label={
                  showPassword ? t.hide : t.show
                }
                aria-pressed={showPassword}
                onClick={() =>
                  setShowPassword(!showPassword)
                }
              >
                {showPassword ? (
                  <EyeOff size={19} />
                ) : (
                  <Eye size={19} />
                )}
              </button>
            </div>

            {!kayit && (
              <a
                href="/forgot-password"
                className="velora-login-forgot"
              >
                {t.forgot}
              </a>
            )}

            <button
              type="submit"
              disabled={loading}
              className="velora-login-submit"
            >
              {loading
                ? t.waiting
                : kayit
                ? t.register
                : t.login}

              {!loading && <ArrowRight size={18} />}
            </button>

          </form>

          {message && (
            <div
              role="status"
              className="velora-login-message"
            >
              {message}
            </div>
          )}

          <div className="velora-login-divider" />

          <button
            type="button"
            disabled={loading}
            className="velora-login-switch"
            onClick={() => {
              setKayit(!kayit);
              setMessage("");
              setShowPassword(false);
            }}
          >
            {kayit
              ? t.existingAccount
              : t.newAccount}
          </button>

        </section>

      </div>

      <footer className="velora-login-footer">

        <div className="velora-login-secure">
          <LockKeyhole size={13} />
          {t.secure}
        </div>

        © {new Date().getFullYear()} VELORA PRIME ELITE
        <br />
        GLOBAL REAL ESTATE

      </footer>

    </main>
  );
}
