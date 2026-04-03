import { Text } from "react-native";
import i18n from "../i18n";

export default function I18nText({
  t,
  style,
  children,
  ...props
}) {
  return (
    <Text style={style} {...props}>
      {t ? i18n.t(t) : children}
    </Text>
  );
}
