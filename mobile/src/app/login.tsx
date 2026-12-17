import { router, useLocalSearchParams, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { Button, ErrorText, Field, Row, Screen, Txt, type InputRef } from "~/components/ui";
import { useAuth } from "~/lib/auth";
import { backend, BackendError } from "~/lib/backend";
import { IS_LIVE } from "~/lib/config";
import { T, errorKey, type DictKey } from "~/lib/i18n";
import { C } from "~/lib/theme";

const PHONE_RE = /^[6-9]\d{9}$/;
const RESEND_AFTER = 30;

function safeNext(next: string | undefined) {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/orders";
}

/** Phone OTP login, same rules as the website. */
export default function Login() {
  const next = safeNext(useLocalSearchParams<{ next?: string }>().next);
  const { user } = useAuth();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DictKey | null>(null);
  const otpRef = useRef<InputRef>(null);

  useEffect(() => {
    if (!user) return;
    // opened as a sheet over the screen that needs login: close it, that screen now shows its content
    if (router.canGoBack()) router.back();
    else router.replace(next as Href);
  }, [user, next]);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function send() {
    setError(null);
    if (!PHONE_RE.test(phone)) return setError("auth.badphone");
    setBusy(true);
    try {
      await backend.sendOtp(phone);
      setSent(true);
      setWait(RESEND_AFTER);
      setTimeout(() => otpRef.current?.focus(), 100);
    } catch (e) {
      setError(errorKey(e instanceof BackendError ? e.code : "OTP_SEND_FAILED"));
    }
    setBusy(false);
  }

  async function verify() {
    setError(null);
    setBusy(true);
    try {
      await backend.verifyOtp(phone, code);
    } catch (e) {
      setError(errorKey(e instanceof BackendError ? e.code : "OTP_INVALID"));
    }
    setBusy(false);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Screen>
        <Txt size={48} center>
          📱
        </Txt>
        <Txt center color={C.masalaSoft}>
          <T k="auth.sub" />
        </Txt>
        {!sent ? (
          <>
            <Row style={{ alignItems: "flex-end" }}>
              <View style={{ paddingBottom: 12 }}>
                <Txt w="bold" size={17}>
                  +91
                </Txt>
              </View>
              <View style={{ flex: 1 }}>
                <Field
                  label={<T k="auth.phone" />}
                  value={phone}
                  onChangeText={(v) => setPhone(v.replace(/\D/g, "").slice(0, 10))}
                  keyboardType="phone-pad"
                  textContentType="telephoneNumber"
                  autoComplete="tel"
                  maxLength={10}
                  autoFocus
                  testID="phone"
                  onSubmitEditing={send}
                />
              </View>
            </Row>
            <Button label={<T k="auth.send" />} onPress={send} busy={busy} disabled={phone.length !== 10} />
          </>
        ) : (
          <>
            <Txt center>
              <T k="auth.sentto" /> <Txt w="bold">+91 {phone}</Txt>
            </Txt>
            <Field
              ref={otpRef}
              label={<T k="auth.otp" />}
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              maxLength={6}
              testID="otp"
              style={{ letterSpacing: 8, fontSize: 24, textAlign: "center" }}
              onSubmitEditing={verify}
            />
            <Button label={<T k="auth.verify" />} onPress={verify} busy={busy} disabled={code.length !== 6} />
            <Row style={{ justifyContent: "space-between" }}>
              <Button
                small
                tone="ghost"
                label={<T k="auth.change" />}
                onPress={() => {
                  setSent(false);
                  setCode("");
                }}
              />
              <Button
                small
                tone="ghost"
                disabled={wait > 0 || busy}
                label={wait > 0 ? <><T k="auth.resendin" /> {wait}s</> : <T k="auth.resend" />}
                onPress={send}
              />
            </Row>
          </>
        )}
        {error && (
          <ErrorText>
            <T k={error} />
          </ErrorText>
        )}
        {!IS_LIVE && (
          <Txt size={13} center color={C.masalaSoft}>
            <T k="auth.demo" />
          </Txt>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}
