import { SymbolView, type SymbolViewProps } from "expo-symbols";
import type { ColorValue } from "react-native";
import { Text } from "react-native";

type Props = {
  name: SymbolViewProps["name"];
  // Shown on the web, where SF Symbols and Material Symbols aren't available.
  emoji: string;
  size: number;
  color: ColorValue;
};

export function Icon({ name, emoji, size, color }: Props) {
  return (
    <SymbolView
      name={name}
      tintColor={color}
      size={size}
      fallback={<Text style={{ fontSize: size * 0.8, lineHeight: size }}>{emoji}</Text>}
    />
  );
}
