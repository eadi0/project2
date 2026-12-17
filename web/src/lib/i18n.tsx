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
    en: "3 or 5 kits every week, delivered free to your hostel or PG. Skip or pause anytime.",
    hi: "हर हफ़्ते 3 या 5 किट्स, आपके हॉस्टल या पीजी पर मुफ़्त डिलीवरी। जब चाहें स्किप या रोकें।",
  },
  "box.price": { en: "Save up to 15% every week", hi: "हर हफ़्ते 15% तक बचत" },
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


  "auth.title": { en: "Login with your phone", hi: "फ़ोन से लॉगिन करें" },
  "auth.sub": { en: "We'll send a 6-digit OTP. No password needed.", hi: "हम 6 अंकों का OTP भेजेंगे। पासवर्ड की ज़रूरत नहीं।" },
  "auth.phone": { en: "Mobile number", hi: "मोबाइल नंबर" },
  "auth.send": { en: "Send OTP", hi: "OTP भेजें" },
  "auth.otp": { en: "Enter OTP", hi: "OTP डालें" },
  "auth.sentto": { en: "Sent to", hi: "भेजा गया" },
  "auth.change": { en: "Change", hi: "बदलें" },
  "auth.verify": { en: "Verify & continue", hi: "वेरिफ़ाई करें" },
  "auth.resend": { en: "Resend OTP", hi: "OTP दोबारा भेजें" },
  "auth.resendin": { en: "Resend in", hi: "दोबारा भेजें" },
  "auth.logout": { en: "Log out", hi: "लॉग आउट" },
  "auth.demo": { en: "Demo mode: use OTP 123456. No real SMS or payment.", hi: "डेमो मोड: OTP 123456 डालें। असली SMS या पेमेंट नहीं होगा।" },
  "auth.badphone": { en: "Enter a valid 10-digit mobile number", hi: "सही 10 अंकों का मोबाइल नंबर डालें" },

  "co.title": { en: "Checkout", hi: "चेकआउट" },
  "co.address": { en: "Delivery address", hi: "डिलीवरी पता" },
  "co.newaddr": { en: "+ Add new address", hi: "+ नया पता जोड़ें" },
  "co.useaddr": { en: "Use this address", hi: "यह पता इस्तेमाल करें" },
  "co.name": { en: "Full name", hi: "पूरा नाम" },
  "co.phone": { en: "Phone", hi: "फ़ोन" },
  "co.line1": { en: "Room no., hostel / PG name", hi: "रूम नंबर, हॉस्टल / पीजी का नाम" },
  "co.line2": { en: "Area, landmark (optional)", hi: "इलाका, लैंडमार्क (वैकल्पिक)" },
  "co.city": { en: "City", hi: "शहर" },
  "co.pincode": { en: "Pincode", hi: "पिनकोड" },
  "co.label.Hostel": { en: "Hostel", hi: "हॉस्टल" },
  "co.label.PG": { en: "PG", hi: "पीजी" },
  "co.label.Home": { en: "Home", hi: "घर" },
  "co.save": { en: "Save for next time", hi: "अगली बार के लिए सेव करें" },
  "co.payment": { en: "Payment", hi: "पेमेंट" },
  "co.upi": { en: "UPI / Cards / Netbanking", hi: "UPI / कार्ड / नेटबैंकिंग" },
  "co.upi.sub": { en: "GPay, PhonePe, Paytm — pay securely with Razorpay", hi: "GPay, PhonePe, Paytm — Razorpay से सुरक्षित पेमेंट" },
  "co.cod": { en: "Cash on delivery", hi: "कैश ऑन डिलीवरी" },
  "co.cod.sub": { en: "Pay cash or UPI to the delivery person", hi: "डिलीवरी वाले को कैश या UPI दें" },
  "co.cod.limit": { en: "Not available above ₹1000", hi: "₹1000 से ऊपर उपलब्ध नहीं" },
  "co.upi.off": { en: "Online payment not set up yet", hi: "ऑनलाइन पेमेंट अभी चालू नहीं" },
  "co.summary": { en: "Order summary", hi: "ऑर्डर सारांश" },
  "co.place": { en: "Place order", hi: "ऑर्डर करें" },
  "co.pay": { en: "Pay", hi: "पेमेंट करें" },
  "co.placing": { en: "Placing order…", hi: "ऑर्डर हो रहा है…" },
  "co.fix": { en: "Please check the highlighted fields", hi: "लाल फ़ील्ड ठीक करें" },

  "pay.demo.title": { en: "Demo UPI payment", hi: "डेमो UPI पेमेंट" },
  "pay.demo.sub": { en: "In the live app Razorpay opens here with GPay / PhonePe / Paytm.", hi: "असली ऐप में यहाँ Razorpay खुलेगा — GPay / PhonePe / Paytm के साथ।" },
  "pay.demo.ok": { en: "Pay successfully", hi: "पेमेंट सफल करें" },
  "pay.demo.fail": { en: "Simulate failure", hi: "पेमेंट फ़ेल करें" },
  "pay.now": { en: "Pay now", hi: "अभी पेमेंट करें" },
  "pay.pending": { en: "Payment pending. Pay within 30 minutes or the order is cancelled.", hi: "पेमेंट बाकी है। 30 मिनट में पेमेंट करें, नहीं तो ऑर्डर रद्द हो जाएगा।" },

  "ord.title": { en: "My orders", hi: "मेरे ऑर्डर" },
  "ord.empty": { en: "No orders yet.", hi: "अभी तक कोई ऑर्डर नहीं।" },
  "ord.track": { en: "Track order", hi: "ऑर्डर ट्रैक करें" },
  "ord.reorder": { en: "Reorder", hi: "फिर से मँगाएँ" },
  "ord.placed": { en: "Order placed! 🎉", hi: "ऑर्डर हो गया! 🎉" },
  "ord.placed.sub": { en: "We'll pack your kits soon. Track the status here.", hi: "हम जल्द आपकी किट्स पैक करेंगे। स्टेटस यहाँ देखें।" },
  "ord.no": { en: "Order", hi: "ऑर्डर" },
  "ord.items": { en: "Items", hi: "सामान" },
  "ord.deliverto": { en: "Delivering to", hi: "डिलीवरी पता" },
  "ord.cancel": { en: "Cancel order", hi: "ऑर्डर रद्द करें" },
  "ord.cancel.confirm": { en: "Cancel this order?", hi: "यह ऑर्डर रद्द करें?" },
  "ord.notfound": { en: "Order not found.", hi: "ऑर्डर नहीं मिला।" },
  "ord.refresh": { en: "Refresh", hi: "रीफ़्रेश" },

  "st.placed": { en: "Order placed", hi: "ऑर्डर हो गया" },
  "st.confirmed": { en: "Confirmed", hi: "कन्फ़र्म" },
  "st.packed": { en: "Packed", hi: "पैक हो गया" },
  "st.shipped": { en: "Shipped", hi: "भेज दिया" },
  "st.out_for_delivery": { en: "Out for delivery", hi: "डिलीवरी पर निकला" },
  "st.delivered": { en: "Delivered", hi: "डिलीवर हो गया" },
  "st.cancelled": { en: "Cancelled", hi: "रद्द" },
  "ps.pending": { en: "Payment pending", hi: "पेमेंट बाकी" },
  "ps.paid": { en: "Paid", hi: "पेमेंट हो गया" },
  "ps.failed": { en: "Payment failed", hi: "पेमेंट फ़ेल" },
  "ps.refunded": { en: "Refunded", hi: "रिफ़ंड हो गया" },
  "ps.cod": { en: "Cash on delivery", hi: "कैश ऑन डिलीवरी" },

  "err.NOT_SIGNED_IN": { en: "Please log in again.", hi: "कृपया दोबारा लॉगिन करें।" },
  "err.EMPTY_CART": { en: "Your cart is empty.", hi: "आपका कार्ट खाली है।" },
  "err.INVALID_QTY": { en: "Quantity must be 1 to 20.", hi: "मात्रा 1 से 20 के बीच हो।" },
  "err.INVALID_ADDRESS": { en: "Please check your address.", hi: "कृपया अपना पता जाँचें।" },
  "err.OUT_OF_STOCK": { en: "Sorry, this kit just went out of stock:", hi: "माफ़ करें, यह किट अभी स्टॉक में नहीं है:" },
  "err.ITEM_UNAVAILABLE": { en: "An item in your cart is no longer available.", hi: "कार्ट का एक सामान अब उपलब्ध नहीं है।" },
  "err.COD_LIMIT": { en: "Cash on delivery is only for orders up to ₹1000.", hi: "कैश ऑन डिलीवरी सिर्फ़ ₹1000 तक के ऑर्डर पर है।" },
  "err.CANNOT_CANCEL": { en: "This order can't be cancelled now.", hi: "यह ऑर्डर अब रद्द नहीं हो सकता।" },
  "err.UPI_UNAVAILABLE": { en: "Online payment isn't available. Choose cash on delivery.", hi: "ऑनलाइन पेमेंट उपलब्ध नहीं। कैश ऑन डिलीवरी चुनें।" },
  "err.PAYMENT_INIT_FAILED": { en: "Couldn't start the payment. Your order is saved — try 'Pay now'.", hi: "पेमेंट शुरू नहीं हो पाया। ऑर्डर सेव है — 'अभी पेमेंट करें' दबाएँ।" },
  "err.PAYMENT_VERIFY_FAILED": { en: "We're confirming your payment. This page updates in a minute.", hi: "हम आपका पेमेंट कन्फ़र्म कर रहे हैं। एक मिनट में अपडेट होगा।" },
  "err.OTP_INVALID": { en: "Wrong or expired OTP.", hi: "गलत या पुराना OTP।" },
  "err.OTP_SEND_FAILED": { en: "Couldn't send OTP. Try again.", hi: "OTP नहीं भेज पाए। फिर कोशिश करें।" },
  "err.OTP_RATE_LIMIT": { en: "Too many attempts. Wait a minute and try again.", hi: "बहुत ज़्यादा कोशिशें। एक मिनट रुककर फिर करें।" },
  "err.NETWORK": { en: "No connection. Check your internet.", hi: "कनेक्शन नहीं। इंटरनेट जाँचें।" },
  "err.UNKNOWN": { en: "Something went wrong. Please try again.", hi: "कुछ गड़बड़ हुई। फिर कोशिश करें।" },

  "bx.how1": { en: "Pick 3 or 5 kits. Change them any week.", hi: "3 या 5 किट्स चुनें। हर हफ़्ते बदल सकते हैं।" },
  "bx.how2": { en: "Delivered free on your chosen day.", hi: "आपके चुने दिन पर मुफ़्त डिलीवरी।" },
  "bx.how3": { en: "Skip a week or pause anytime. No lock-in.", hi: "कभी भी हफ़्ता स्किप करें या रोकें। कोई बंधन नहीं।" },
  "bx.step1": { en: "1. Pick your box", hi: "1. अपना बॉक्स चुनें" },
  "bx.step2": { en: "2. Choose your kits", hi: "2. अपनी किट्स चुनें" },
  "bx.step3": { en: "3. Delivery day", hi: "3. डिलीवरी का दिन" },
  "bx.step4": { en: "4. Address & payment", hi: "4. पता और पेमेंट" },
  "bx.kitsweek": { en: "kits a week", hi: "किट्स हर हफ़्ते" },
  "bx.save": { en: "off", hi: "छूट" },
  "bx.selected": { en: "selected", hi: "चुनी गईं" },
  "bx.first": { en: "First box arrives", hi: "पहला बॉक्स आएगा" },
  "bx.weekly": { en: "Every week", hi: "हर हफ़्ते" },
  "bx.kitsprice": { en: "Kits price", hi: "किट्स की कीमत" },
  "bx.discount": { en: "Box discount", hi: "बॉक्स छूट" },
  "bx.start": { en: "Start my box", hi: "मेरा बॉक्स शुरू करें" },
  "bx.pickmore": { en: "Pick your kits first", hi: "पहले किट्स चुनें" },
  "bx.cod.sub": { en: "Pay cash each week when the box arrives", hi: "हर हफ़्ते बॉक्स आने पर कैश दें" },
  "bx.upi.note": {
    en: "You pay for the first box now. After that, each week's order is created 2 days before delivery and you pay it by UPI from your box page.",
    hi: "पहले बॉक्स का पेमेंट अभी होगा। उसके बाद हर हफ़्ते का ऑर्डर डिलीवरी से 2 दिन पहले बनेगा, जिसका पेमेंट आप बॉक्स पेज से UPI से करेंगे।",
  },
  "bx.login": { en: "Log in to start your box", hi: "बॉक्स शुरू करने के लिए लॉगिन करें" },
  "bx.have": { en: "You already have a student box.", hi: "आपका स्टूडेंट बॉक्स पहले से चालू है।" },
  "bx.manage": { en: "Manage my box", hi: "मेरा बॉक्स मैनेज करें" },

  "bxm.title": { en: "My student box", hi: "मेरा स्टूडेंट बॉक्स" },
  "bxm.next": { en: "Next box", hi: "अगला बॉक्स" },
  "bxm.every": { en: "Delivered every", hi: "डिलीवरी हर" },
  "bxm.status.active": { en: "Active", hi: "चालू" },
  "bxm.status.paused": { en: "Paused", hi: "रुका हुआ" },
  "bxm.status.cancelled": { en: "Cancelled", hi: "बंद" },
  "bxm.kits": { en: "Kits in your box", hi: "आपके बॉक्स की किट्स" },
  "bxm.change": { en: "Change kits", hi: "किट्स बदलें" },
  "bxm.savekits": { en: "Save kits", hi: "किट्स सेव करें" },
  "bxm.keep": { en: "Keep current", hi: "रहने दें" },
  "bxm.applies": { en: "Changes apply from the next box that isn't ordered yet.", hi: "बदलाव अगले बॉक्स से लागू होंगे जो अभी ऑर्डर नहीं हुआ।" },
  "bxm.skip": { en: "Skip next week", hi: "अगला हफ़्ता स्किप करें" },
  "bxm.pause": { en: "Pause box", hi: "बॉक्स रोकें" },
  "bxm.resume": { en: "Resume box", hi: "बॉक्स फिर शुरू करें" },
  "bxm.cancel": { en: "Cancel box", hi: "बॉक्स बंद करें" },
  "bxm.cancel.confirm": {
    en: "Stop your student box? Boxes already ordered will still be delivered.",
    hi: "स्टूडेंट बॉक्स बंद करें? जो बॉक्स ऑर्डर हो चुके हैं, वो फिर भी आएँगे।",
  },
  "bxm.paused.note": { en: "Paused. No boxes until you resume.", hi: "रुका हुआ है। फिर शुरू करने तक कोई बॉक्स नहीं।" },
  "bxm.history": { en: "Your boxes", hi: "आपके बॉक्स" },
  "bxm.payby": { en: "Pay by", hi: "पेमेंट की आख़िरी तारीख" },
  "bxm.due": { en: "This week's box is waiting for payment", hi: "इस हफ़्ते के बॉक्स का पेमेंट बाकी है" },
  "bxm.demo.next": { en: "Demo: create next week's box", hi: "डेमो: अगले हफ़्ते का बॉक्स बनाएँ" },
  "bxm.none": { en: "You don't have a student box yet.", hi: "आपका अभी कोई स्टूडेंट बॉक्स नहीं है।" },
  "bxm.done": { en: "Saved ✓", hi: "सेव हो गया ✓" },

  "ord.box": { en: "Student box", hi: "स्टूडेंट बॉक्स" },
  "ord.deliveron": { en: "Delivery on", hi: "डिलीवरी" },

  "day.1": { en: "Monday", hi: "सोमवार" },
  "day.2": { en: "Tuesday", hi: "मंगलवार" },
  "day.3": { en: "Wednesday", hi: "बुधवार" },
  "day.4": { en: "Thursday", hi: "गुरुवार" },
  "day.5": { en: "Friday", hi: "शुक्रवार" },
  "day.6": { en: "Saturday", hi: "शनिवार" },
  "day.7": { en: "Sunday", hi: "रविवार" },

  "err.KIT_COUNT": { en: "Pick exactly the number of kits in your box.", hi: "बॉक्स में जितनी किट्स हैं, उतनी ही चुनें।" },
  "err.PLAN_UNAVAILABLE": { en: "This box isn't available any more.", hi: "यह बॉक्स अब उपलब्ध नहीं है।" },
  "err.INVALID_DAY": { en: "Please choose a delivery day.", hi: "डिलीवरी का दिन चुनें।" },
  "err.ALREADY_SUBSCRIBED": { en: "You already have a student box.", hi: "आपका स्टूडेंट बॉक्स पहले से चालू है।" },
  "err.NO_SUBSCRIPTION": { en: "You don't have a student box.", hi: "आपका कोई स्टूडेंट बॉक्स नहीं है।" },
  "err.NOT_ACTIVE": { en: "Resume your box first.", hi: "पहले बॉक्स फिर शुरू करें।" },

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

/** Error code from the backend → translated message key. */
export function errorKey(code: string): DictKey {
  const key = `err.${code}`;
  return key in DICT ? (key as DictKey) : "err.UNKNOWN";
}

export function useFormatDate() {
  const { lang } = useLang();
  return useCallback(
    (iso: string) =>
      new Date(iso).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      }),
    [lang],
  );
}

/** "Wed, 23 Dec" from "2026-12-23" (a calendar date, no time zone shifts). */
export function useFormatDay() {
  const { lang } = useLang();
  return useCallback(
    (isoDate: string) => {
      const [y, m, d] = isoDate.split("-").map(Number);
      return new Date(y, m - 1, d).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
    },
    [lang],
  );
}
