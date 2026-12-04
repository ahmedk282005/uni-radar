import { SymbolView, type SymbolViewProps } from "expo-symbols";
import type { ColorValue } from "react-native";

type Props = {
  name: SymbolViewProps["name"];
  size: number;
  color: ColorValue;
};

// SF Symbols on iOS, Material Symbols on Android. The web uses the Android icon too, so each
// icon only needs an `ios` and an `android` name.
export function Icon({ name, size, color }: Props) {
  const withWeb = typeof name === "object" && name.web === undefined ? { ...name, web: name.android } : name;
  return <SymbolView name={withWeb} tintColor={color} size={size} />;
}
