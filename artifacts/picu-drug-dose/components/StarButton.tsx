import { Feather } from "@expo/vector-icons";
import React from "react";
import { TouchableOpacity } from "react-native";

interface StarButtonProps {
  isFav: boolean;
  onToggle: () => void;
  size?: number;
  color?: string;
}

export function StarButton({ isFav, onToggle, size = 20, color = "#F59E0B" }: StarButtonProps) {
  return (
    <TouchableOpacity
      onPress={onToggle}
      activeOpacity={0.7}
      // O2: 48 px glove-friendly target (was ~22 px + hitSlop).
      accessibilityRole="button"
      accessibilityLabel={isFav ? "Remove from favorites" : "Add to favorites"}
      style={{
        width: 48,
        height: 48,
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <Feather
        name={isFav ? "star" : "star"}
        size={size}
        color={isFav ? color : "#83ACA1"}
      />
    </TouchableOpacity>
  );
}
