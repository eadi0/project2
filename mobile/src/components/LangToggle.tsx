import { Pressable, View } from "react-native";
import { useLang } from "~/lib/i18n";
import { C, radius } from "~/lib/theme";
import { Txt } from "./ui";

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Language"
      style={{ flexDirection: "row", borderWidth: 1, borderColor: "rgba(74,38,23,0.2)", borderRadius: radius.pill, padding: 2, backgroundColor: C.white }}
    >
      {(["en", "hi"] as const).map((l) => (
        <Pressable
          key={l}
          accessibilityRole="radio"
          accessibilityState={{ checked: lang === l }}
          accessibilityLabel={l === "en" ? "English" : "हिंदी"}
          onPress={() => setLang(l)}
          style={{ backgroundColor: lang === l ? C.masala : "transparent", borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 3 }}
        >
          <Txt w="bold" size={13} color={lang === l ? C.cream : C.masala}>
            {l === "en" ? "EN" : "हिं"}
          </Txt>
        </Pressable>
      ))}
    </View>
  );
}
