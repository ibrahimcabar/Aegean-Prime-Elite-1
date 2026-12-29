"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import {
  Send,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

type Language = "tr" | "en" | "de" | "ru" | "ar";

type Props = {
  propertyId: number | string;
  privacyUrl: string;
};

const translations = {
  tr: {
    eyebrow: "VELORA PRIME ELITE",
    title: "Bu ilanla ilgileniyor musunuz?",
    subtitle: "Gayrimenkul danışmanımız sizinle iletişime geçsin.",
    type: "Talep türü",
    information: "Bilgi almak istiyorum",
    viewing: "Randevu almak istiyorum",
    purchase: "Satın almak istiyorum",
    name: "Adınız ve soyadınız",
    email: "E-posta adresiniz",
    phone: "Telefon numaranız",
    contact: "E-posta veya telefon bilgilerinden en az biri zorunludur.",
    message: "Mesajınız",
    placeholder: "Bu ilan hakkında bilgi almak istiyorum.",
    privacy: "Aydınlatma metnini okudum.",
    privacyLink: "Aydınlatma metni",
    send: "Talep Gönder",
    sending: "Gönderiliyor...",
    secure: "Bilgileriniz güvenli şekilde işlenir.",
    success: "Talebiniz başarıyla gönderildi.",
    successDetail: "Gayrimenkul danışmanımız sizinle iletişime geçecektir.",
    again: "Yeni talep oluştur",
    required: "Lütfen gerekli alanları doldurun.",
    invalidName: "Lütfen geçerli bir ad ve soyad girin.",
    invalidEmail: "Lütfen geçerli bir e-posta adresi girin.",
    invalidPhone: "Lütfen geçerli bir telefon numarası girin.",
    invalidMessage: "Lütfen geçerli bir mesaj yazın.",
    privacyRequired: "Lütfen aydınlatma metnini okuyup işaretleyin.",
    duplicate: "Benzer bir talebi yakın zamanda gönderdiniz.",
    limit: "Çok fazla talep gönderdiniz. Lütfen daha sonra tekrar deneyin.",
    unavailable: "Bu ilan artık mevcut değil.",
    error: "Talebiniz gönderilemedi. Lütfen tekrar deneyin.",
  },
  en: {
    eyebrow: "VELORA PRIME ELITE",
    title: "Interested in this property?",
    subtitle: "Let our real estate advisor contact you.",
    type: "Inquiry type",
    information: "Request information",
    viewing: "Schedule a viewing",
    purchase: "Interested in purchasing",
    name: "Full name",
    email: "Email address",
    phone: "Phone number",
    contact: "At least one email address or phone number is required.",
    message: "Your message",
    placeholder: "I would like more information about this property.",
    privacy: "I have read the privacy notice.",
    privacyLink: "Privacy notice",
    send: "Send Inquiry",
    sending: "Sending...",
    secure: "Your information is processed securely.",
    success: "Your inquiry has been sent successfully.",
    successDetail: "Our real estate advisor will contact you.",
    again: "Create another inquiry",
    required: "Please complete the required fields.",
    invalidName: "Please enter a valid full name.",
    invalidEmail: "Please enter a valid email address.",
    invalidPhone: "Please enter a valid phone number.",
    invalidMessage: "Please enter a valid message.",
    privacyRequired: "Please acknowledge the privacy notice.",
    duplicate: "You have recently submitted a similar inquiry.",
    limit: "Too many requests. Please try again later.",
    unavailable: "This property is no longer available.",
    error: "Your inquiry could not be sent. Please try again.",
  },
  de: {
    eyebrow: "VELORA PRIME ELITE",
    title: "Interesse an dieser Immobilie?",
    subtitle: "Unser Immobilienberater kontaktiert Sie gerne.",
    type: "Art der Anfrage",
    information: "Informationen anfordern",
    viewing: "Besichtigung vereinbaren",
    purchase: "Kaufinteresse",
    name: "Vor- und Nachname",
    email: "E-Mail-Adresse",
    phone: "Telefonnummer",
    contact: "Eine E-Mail-Adresse oder Telefonnummer ist erforderlich.",
    message: "Ihre Nachricht",
    placeholder: "Ich möchte weitere Informationen zu dieser Immobilie.",
    privacy: "Ich habe die Datenschutzhinweise gelesen.",
    privacyLink: "Datenschutzhinweise",
    send: "Anfrage senden",
    sending: "Wird gesendet...",
    secure: "Ihre Daten werden sicher verarbeitet.",
    success: "Ihre Anfrage wurde erfolgreich gesendet.",
    successDetail: "Unser Immobilienberater wird Sie kontaktieren.",
    again: "Weitere Anfrage erstellen",
    required: "Bitte füllen Sie die erforderlichen Felder aus.",
    invalidName: "Bitte geben Sie einen gültigen Namen ein.",
    invalidEmail: "Bitte geben Sie eine gültige E-Mail-Adresse ein.",
    invalidPhone: "Bitte geben Sie eine gültige Telefonnummer ein.",
    invalidMessage: "Bitte geben Sie eine gültige Nachricht ein.",
    privacyRequired: "Bitte bestätigen Sie die Datenschutzhinweise.",
    duplicate: "Sie haben kürzlich eine ähnliche Anfrage gesendet.",
    limit: "Zu viele Anfragen. Bitte versuchen Sie es später erneut.",
    unavailable: "Diese Immobilie ist nicht mehr verfügbar.",
    error: "Ihre Anfrage konnte nicht gesendet werden. Bitte versuchen Sie es erneut.",
  },
  ru: {
    eyebrow: "VELORA PRIME ELITE",
    title: "Заинтересованы в этой недвижимости?",
    subtitle: "Наш консультант по недвижимости свяжется с вами.",
    type: "Тип запроса",
    information: "Получить информацию",
    viewing: "Записаться на просмотр",
    purchase: "Интересует покупка",
    name: "Имя и фамилия",
    email: "Электронная почта",
    phone: "Номер телефона",
    contact: "Укажите электронную почту или номер телефона.",
    message: "Ваше сообщение",
    placeholder: "Я хотел бы получить информацию об этой недвижимости.",
    privacy: "Я ознакомился с уведомлением о конфиденциальности.",
    privacyLink: "Уведомление о конфиденциальности",
    send: "Отправить запрос",
    sending: "Отправка...",
    secure: "Ваши данные обрабатываются безопасно.",
    success: "Ваш запрос успешно отправлен.",
    successDetail: "Наш консультант свяжется с вами.",
    again: "Создать новый запрос",
    required: "Заполните обязательные поля.",
    invalidName: "Введите корректное имя.",
    invalidEmail: "Введите корректный адрес электронной почты.",
    invalidPhone: "Введите корректный номер телефона.",
    invalidMessage: "Введите корректное сообщение.",
    privacyRequired: "Подтвердите ознакомление с уведомлением.",
    duplicate: "Вы недавно отправили похожий запрос.",
    limit: "Слишком много запросов. Попробуйте позже.",
    unavailable: "Этот объект больше недоступен.",
    error: "Не удалось отправить запрос. Попробуйте снова.",
  },
  ar: {
    eyebrow: "VELORA PRIME ELITE",
    title: "هل أنت مهتم بهذا العقار؟",
    subtitle: "سيتواصل معك مستشارنا العقاري.",
    type: "نوع الطلب",
    information: "طلب معلومات",
    viewing: "حجز موعد للمعاينة",
    purchase: "مهتم بالشراء",
    name: "الاسم الكامل",
    email: "البريد الإلكتروني",
    phone: "رقم الهاتف",
    contact: "يجب إدخال البريد الإلكتروني أو رقم الهاتف على الأقل.",
    message: "رسالتك",
    placeholder: "أرغب في الحصول على معلومات إضافية عن هذا العقار.",
    privacy: "لقد قرأت إشعار الخصوصية.",
    privacyLink: "إشعار الخصوصية",
    send: "إرسال الطلب",
    sending: "جارٍ الإرسال...",
    secure: "تتم معالجة بياناتك بشكل آمن.",
    success: "تم إرسال طلبك بنجاح.",
    successDetail: "سيتواصل معك مستشارنا العقاري.",
    again: "إنشاء طلب جديد",
    required: "يرجى ملء الحقول المطلوبة.",
    invalidName: "يرجى إدخال اسم صحيح.",
    invalidEmail: "يرجى إدخال بريد إلكتروني صحيح.",
    invalidPhone: "يرجى إدخال رقم هاتف صحيح.",
    invalidMessage: "يرجى إدخال رسالة صحيحة.",
    privacyRequired: "يرجى تأكيد قراءة إشعار الخصوصية.",
    duplicate: "لقد أرسلت طلبًا مشابهًا مؤخرًا.",
    limit: "طلبات كثيرة جدًا. يرجى المحاولة لاحقًا.",
    unavailable: "هذا العقار لم يعد متاحًا.",
    error: "تعذر إرسال طلبك. يرجى المحاولة مرة أخرى.",
  },
};

const supportedLanguages = [
  "tr",
  "en",
  "de",
  "ru",
  "ar",
];

const initialForm = {
  inquiry_type: "information",
  full_name: "",
  email: "",
  phone: "",
  message: "",
  privacy_acknowledged: false,
  website: "",
};

export default function PropertyInquiryForm({
  propertyId,
  privacyUrl,
}: Props) {
  const [language, setLanguage] =
    useState<Language>("en");

  const [form, setForm] = useState(initialForm);

  const [sending, setSending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const submittingRef = useRef(false);

  const t = translations[language];

  useEffect(() => {
    const detectLanguage = () => {
      try {
        const pathLanguage = window.location.pathname
          .split("/")[1]
          ?.toLowerCase();

        const savedLanguage = localStorage.getItem(
          "aegean-language"
        );

        const browserLanguage = navigator.language
          .split("-")[0]
          .toLowerCase();

        const detected = [
          pathLanguage,
          savedLanguage,
          browserLanguage,
        ].find(
          (value) =>
            value &&
            supportedLanguages.includes(value)
        );

        setLanguage(
          (detected || "en") as Language
        );
      } catch {
        setLanguage("en");
      }
    };

    detectLanguage();

    window.addEventListener(
      "storage",
      detectLanguage
    );

    return () => {
      window.removeEventListener(
        "storage",
        detectLanguage
      );
    };
  }, []);

  function updateField<
    K extends keyof typeof initialForm
  >(
    field: K,
    value: (typeof initialForm)[K]
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setError("");
  }

  function getErrorMessage(code: string) {
    switch (code) {
      case "INVALID_FULL_NAME":
        return t.invalidName;

      case "CONTACT_REQUIRED":
        return t.contact;

      case "INVALID_EMAIL":
        return t.invalidEmail;

      case "INVALID_PHONE":
        return t.invalidPhone;

      case "INVALID_MESSAGE":
        return t.invalidMessage;

      case "PRIVACY_ACKNOWLEDGMENT_REQUIRED":
        return t.privacyRequired;

      case "DUPLICATE_INQUIRY":
        return t.duplicate;

      case "INQUIRY_RATE_LIMIT":
      case "INQUIRY_IP_RATE_LIMIT":
        return t.limit;

      case "PROPERTY_NOT_AVAILABLE":
        return t.unavailable;

      default:
        return t.error;
    }
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (submittingRef.current) return;

    setError("");

    const fullName = form.full_name.trim();
    const email = form.email.trim();
    const phone = form.phone.trim();
    const message = form.message.trim();

    if (
      fullName.length < 2 ||
      fullName.length > 150
    ) {
      setError(t.invalidName);
      return;
    }

    if (!email && !phone) {
      setError(t.contact);
      return;
    }

    if (
      email &&
      (
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      )
    ) {
      setError(t.invalidEmail);
      return;
    }

    if (
      phone &&
      (
        phone.length > 50 ||
        !/^\+?[\d\s().-]+$/.test(phone) ||
        phone.replace(/\D/g, "").length < 7 ||
        phone.replace(/\D/g, "").length > 15
      )
    ) {
      setError(t.invalidPhone);
      return;
    }

    if (
      message.length < 1 ||
      message.length > 3000
    ) {
      setError(t.invalidMessage);
      return;
    }

    if (!form.privacy_acknowledged) {
      setError(t.privacyRequired);
      return;
    }

    submittingRef.current = true;
    setSending(true);

    try {
      const response = await fetch(
        "/api/property-inquiries",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            property_id: propertyId,
            inquiry_type: form.inquiry_type,
            full_name: fullName,
            email,
            phone,
            message,
            language,
            privacy_acknowledged:
              form.privacy_acknowledged,
            website: form.website,
          }),
        }
      );

      const data = await response.json();

      if (
        response.ok &&
        data.success === true
      ) {
        setSuccess(true);
        setForm({ ...initialForm });
      } else if (response.status === 429) {
        setError(t.limit);
      } else {
        setError(
          getErrorMessage(data.error)
        );
      }
    } catch {
      setError(t.error);
    } finally {
      submittingRef.current = false;
      setSending(false);
    }
  }

  return (
    <section
      className="vpe-inquiry-card"
      dir={language === "ar" ? "rtl" : "ltr"}
      lang={language}
    >
      <div className="vpe-inquiry-eyebrow">
        {t.eyebrow}
      </div>

      <h2 className="vpe-inquiry-title">
        {t.title}
      </h2>

      <p className="vpe-inquiry-subtitle">
        {t.subtitle}
      </p>

      {success ? (
        <div
          className="vpe-inquiry-success"
          role="status"
        >
          <CheckCircle2 size={42} />

          <h3>{t.success}</h3>

          <p>{t.successDetail}</p>

          <button
            type="button"
            className="vpe-inquiry-again"
            onClick={() => {
              setSuccess(false);
              setError("");
            }}
          >
            {t.again}
          </button>
        </div>
      ) : (
        <form
          className="vpe-inquiry-form"
          onSubmit={handleSubmit}
          noValidate
        >
          <fieldset
            className="vpe-inquiry-fields"
            disabled={sending}
          >
            <label className="vpe-inquiry-field">
              <span>{t.type}</span>

              <select
                value={form.inquiry_type}
                onChange={(event) =>
                  updateField(
                    "inquiry_type",
                    event.target.value
                  )
                }
              >
                <option value="information">
                  {t.information}
                </option>

                <option value="viewing">
                  {t.viewing}
                </option>

                <option value="purchase">
                  {t.purchase}
                </option>
              </select>
            </label>

            <label className="vpe-inquiry-field">
              <span>{t.name} *</span>

              <input
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={150}
                value={form.full_name}
                onChange={(event) =>
                  updateField(
                    "full_name",
                    event.target.value
                  )
                }
              />
            </label>

            <label className="vpe-inquiry-field">
              <span>{t.email}</span>

              <input
                type="email"
                autoComplete="email"
                inputMode="email"
                dir="ltr"
                maxLength={254}
                placeholder="name@example.com"
                value={form.email}
                onChange={(event) =>
                  updateField(
                    "email",
                    event.target.value
                  )
                }
              />
            </label>

            <label className="vpe-inquiry-field">
              <span>{t.phone}</span>

              <input
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                dir="ltr"
                maxLength={50}
                placeholder="+90 5XX XXX XX XX"
                value={form.phone}
                onChange={(event) =>
                  updateField(
                    "phone",
                    event.target.value
                  )
                }
              />
            </label>

            <p className="vpe-inquiry-contact-note">
              {t.contact}
            </p>

            <label className="vpe-inquiry-field">
              <span>{t.message} *</span>

              <textarea
                rows={4}
                required
                maxLength={3000}
                placeholder={t.placeholder}
                value={form.message}
                onChange={(event) =>
                  updateField(
                    "message",
                    event.target.value
                  )
                }
              />

              <small className="vpe-inquiry-counter">
                {form.message.length} / 3000
              </small>
            </label>

            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "-10000px",
                width: 1,
                height: 1,
                overflow: "hidden",
              }}
            >
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={form.website}
                onChange={(event) =>
                  updateField(
                    "website",
                    event.target.value
                  )
                }
              />
            </div>

            <div className="vpe-inquiry-privacy">
              <label>
                <input
                  type="checkbox"
                  required
                  checked={
                    form.privacy_acknowledged
                  }
                  onChange={(event) =>
                    updateField(
                      "privacy_acknowledged",
                      event.target.checked
                    )
                  }
                />

                <span>{t.privacy}</span>
              </label>

              <a
                href={privacyUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t.privacyLink}
              </a>
            </div>
          </fieldset>

          {error && (
            <div
              className="vpe-inquiry-error"
              role="alert"
            >
              <AlertCircle size={19} />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="vpe-inquiry-submit"
            disabled={sending}
          >
            {sending ? (
              <Loader2
                size={19}
                className="vpe-inquiry-spinner"
              />
            ) : (
              <Send size={19} />
            )}

            {sending ? t.sending : t.send}
          </button>

          <div className="vpe-inquiry-secure">
            <ShieldCheck size={16} />
            <span>{t.secure}</span>
          </div>
        </form>
      )}
    </section>
  );
}
