"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { Bi, Lang } from "./types";

const DICT = {
  "brand.tagline": { en: "Ek dish, ek kit", hi: "एक डिश, एक किट" },
  "nav.home": { en: "Home", hi: "होम" },
  "nav.kits": { en: "Kits", hi: "किट्स" },
  "nav.box": { en: "Student Box", hi: "स्टूडेंट बॉक्स" },
  "nav.cart": { en: "Cart", hi: "कार्ट" },
  "nav.orders": { en: "Orders", hi: "ऑर्डर" },
  "nav.login": { en: "Login", hi: "लॉगिन" },

  "hero.title": { en: "Perfect masala. Exact quantity. Every time.", hi: "सही मसाला। सही मात्रा। हर बार।" },
  "hero.sub": {
    en: "One pre-mixed packet for one dish, measured for 1, 2 or 4 people. Add the fresh stuff, follow the steps, eat well — even in a hostel room.",
    hi: "एक डिश के लिए एक पैकेट, 1, 2 या 4 लोगों के हिसाब से नपा हुआ। ताज़ी चीज़ें डालें, स्टेप्स फ़ॉलो करें — हॉस्टल रूम में भी बढ़िया खाना।",
  },
  "hero.cta": { en: "Shop kits", hi: "किट्स देखें" },
  "hero.cta2": { en: "Student weekly box", hi: "स्टूडेंट वीकली बॉक्स" },
  "hero.badge1": { en: "No measuring", hi: "नापने की ज़रूरत नहीं" },
  "hero.badge2": { en: "Gas · Induction · Cooker", hi: "गैस · इंडक्शन · कुकर" },
  "hero.badge3": { en: "From ₹25", hi: "₹25 से शुरू" },

  "how.title": { en: "How it works", hi: "कैसे काम करता है" },
  "how.1.t": { en: "Pick a dish", hi: "डिश चुनें" },
  "how.1.d": { en: "Choose your kit and how many people are eating.", hi: "अपनी किट चुनें और कितने लोग खाएँगे।" },
  "how.2.t": { en: "Get the fresh stuff", hi: "ताज़ी चीज़ें लाएँ" },
  "how.2.d": { en: "We tell you exactly what to buy — '2 tomatoes', not 'as needed'.", hi: "हम बताते हैं क्या खरीदना है — '2 टमाटर', 'ज़रूरत अनुसार' नहीं।" },
  "how.3.t": { en: "Scan & cook", hi: "स्कैन करें और पकाएँ" },
  "how.3.d": { en: "Scan the QR on the packet for steps + video for your stove.", hi: "पैकेट का QR स्कैन करें — आपके चूल्हे के लिए स्टेप्स + वीडियो।" },

  "story.title": { en: "Why we started", hi: "हमने क्यों शुरू किया" },
  "story.body": {
    en: "In our first hostel year we had a kadhai, an induction and zero idea how much haldi is 'a pinch'. Masala boxes at home took years to understand. So we made it simple: every dish gets its own packet, already balanced, already measured. You bring the paneer — we bring the confidence.",
    hi: "हॉस्टल के पहले साल में हमारे पास कढ़ाई थी, इंडक्शन था, पर ये नहीं पता था कि 'चुटकी भर' हल्दी कितनी होती है। घर का मसाला डिब्बा समझने में सालों लगते हैं। इसलिए हमने इसे आसान बनाया: हर डिश का अपना पैकेट, पहले से संतुलित, पहले से नपा हुआ। पनीर आप लाइए — भरोसा हम देंगे।",
  },

  "best.title": { en: "Bestsellers", hi: "सबसे ज़्यादा बिकने वाले" },
  "best.all": { en: "See all kits", hi: "सभी किट्स देखें" },

  "box.title": { en: "Student Weekly Box", hi: "स्टूडेंट वीकली बॉक्स" },
  "box.body": {
    en: "5 different kits every week, delivered to your hostel or PG. Skip or pause anytime.",
    hi: "हर हफ़्ते 5 अलग किट्स, आपके हॉस्टल या पीजी पर। जब चाहें स्किप या रोकें।",
  },
  "box.price": { en: "from ₹179/week", hi: "₹179/हफ़्ता से" },
  "box.cta": { en: "Build my box", hi: "मेरा बॉक्स बनाएँ" },
  "soon": { en: "Coming soon", hi: "जल्द आ रहा है" },

  "catalog.title": { en: "All masala kits", hi: "सभी मसाला किट्स" },
  "catalog.sub": { en: "Every kit is one meal. Pick the size for 1, 2 or 4 people.", hi: "हर किट एक बार का खाना है। 1, 2 या 4 लोगों का साइज़ चुनें।" },
  "filter.all": { en: "All", hi: "सभी" },
  "filter.veg": { en: "Veg", hi: "शाकाहारी" },
  "filter.nonveg": { en: "Non-veg", hi: "मांसाहारी" },

  "kit.from": { en: "from", hi: "शुरू" },
  "kit.mins": { en: "min", hi: "मिनट" },
  "kit.veg": { en: "Veg", hi: "शाकाहारी" },
  "kit.nonveg": { en: "Non-veg", hi: "मांसाहारी" },
  "kit.spice": { en: "Spice", hi: "तीखापन" },
  "kit.serves": { en: "How many people?", hi: "कितने लोग?" },
  "kit.person": { en: "person", hi: "व्यक्ति" },
  "kit.people": { en: "people", hi: "लोग" },
  "kit.add": { en: "Add to cart", hi: "कार्ट में डालें" },
  "kit.added": { en: "Added ✓", hi: "जुड़ गया ✓" },
  "kit.off": { en: "off", hi: "छूट" },
  "kit.inside": { en: "What's in the packet", hi: "पैकेट में क्या है" },
  "kit.youneed": { en: "You need to buy", hi: "आपको लाना है" },
  "kit.recipe": { en: "Recipe guide", hi: "रेसिपी गाइड" },
  "kit.qr": { en: "Scan to open steps + video on your phone", hi: "फ़ोन पर स्टेप्स + वीडियो के लिए स्कैन करें" },
  "kit.openrecipe": { en: "Open cooking mode", hi: "कुकिंग मोड खोलें" },

  "method.gas": { en: "Gas", hi: "गैस" },
  "method.induction": { en: "Induction", hi: "इंडक्शन" },
  "method.cooker": { en: "Pressure cooker", hi: "प्रेशर कुकर" },

  "recipe.video": { en: "Video", hi: "वीडियो" },
  "recipe.novideo": { en: "Video coming soon — steps below are complete.", hi: "वीडियो जल्द आ रहा है — नीचे के स्टेप्स पूरे हैं।" },
  "recipe.tapstep": { en: "Tap a step when done", hi: "स्टेप पूरा होने पर टैप करें" },
  "recipe.buy": { en: "Buy this kit", hi: "यह किट खरीदें" },

  "cart.title": { en: "Your cart", hi: "आपका कार्ट" },
  "cart.empty": { en: "Your cart is empty.", hi: "आपका कार्ट खाली है।" },
  "cart.subtotal": { en: "Subtotal", hi: "कुल" },
  "cart.delivery": { en: "Delivery", hi: "डिलीवरी" },
  "cart.free": { en: "FREE", hi: "मुफ़्त" },
  "cart.total": { en: "Total", hi: "कुल राशि" },
  "cart.freeleft": { en: "more for free delivery", hi: "और जोड़ें, मुफ़्त डिलीवरी के लिए" },
  "cart.checkout": { en: "Checkout", hi: "चेकआउट" },
  "cart.remove": { en: "Remove", hi: "हटाएँ" },

  "footer.made": { en: "Made for hostels, PGs and first kitchens.", hi: "हॉस्टल, पीजी और पहली रसोई के लिए।" },
} satisfies Record<string, Bi>;

export type DictKey = keyof typeof DICT;

type Ctx = { lang: Lang; setLang: (l: Lang) => void };
const LangContext = createContext<Ctx>({ lang: "en", setLang: () => {} });

const STORAGE_KEY = "mk-lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync from localStorage after hydration
    if (saved === "hi" || saved === "en") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem(STORAGE_KEY, l);
  }, []);

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}

export function useT() {
  const { lang } = useLang();
  return useCallback((key: DictKey) => DICT[key][lang], [lang]);
}

/** UI string from the dictionary. Usable inside Server Components. */
export function T({ k }: { k: DictKey }) {
  const { lang } = useLang();
  return <>{DICT[k][lang]}</>;
}

/** Bilingual data value (product name, step text...). */
export function L({ v }: { v: Bi }) {
  const { lang } = useLang();
  return <>{v[lang]}</>;
}

/** "for 2 people" / "2 लोगों के लिए" — word order differs, so it can't be glued from parts. */
export function ServesLabel({ serves }: { serves: number }) {
  const { lang } = useLang();
  if (lang === "hi") return <>{serves} {serves === 1 ? "व्यक्ति" : "लोगों"} के लिए</>;
  return <>for {serves} {serves === 1 ? "person" : "people"}</>;
}
