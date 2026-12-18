import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { getPresetById } from '../data/presets';
import { CATEGORY_META, DARK_COLORS, type ThemeColors } from '../theme/colors';
import type { SubscriptionCategory } from '../types/subscription';

interface ServiceAvatarProps {
  category: SubscriptionCategory;
  presetId?: string;
  customImage?: string;
  size?: number;
  colors?: ThemeColors;
}

export const ServiceAvatar: React.FC<ServiceAvatarProps> = ({
  category,
  presetId,
  customImage,
  size = 44,
  colors = DARK_COLORS,
}) => {
  const radius = Math.round(size * 0.28);

  // 1. Foto personalizada tem prioridade máxima
  if (customImage) {
    return (
      <Image
        source={{ uri: customImage }}
        style={[
          styles.image,
          {
            width: size,
            height: size,
            borderRadius: radius,
            borderColor: colors.borderSubtle,
            backgroundColor: colors.surfaceElevated,
          },
        ]}
        resizeMode="cover"
      />
    );
  }

  // 2. Logótipo oficial da app predefinida ou ícone específico de conta fixa (Água, Luz, Casa...)
  const preset = getPresetById(presetId);
  if (preset?.logo) {
    return (
      <Image
        source={preset.logo}
        style={[
          styles.image,
          {
            width: size,
            height: size,
            borderRadius: radius,
            borderColor: colors.borderSubtle,
            backgroundColor: colors.surfaceElevated,
          },
        ]}
        resizeMode="cover"
      />
    );
  }

  if (preset?.icon) {
    return (
      <View
        style={[
          styles.box,
          {
            width: size,
            height: size,
            borderRadius: radius,
            backgroundColor: preset.iconBg ?? colors.primarySoft,
          },
        ]}
      >
        <Ionicons
          name={preset.icon}
          size={Math.round(size * 0.48)}
          color={preset.iconColor ?? colors.primary}
        />
      </View>
    );
  }

  // 3. Ícone de categoria por defeito
  const categoryMeta = CATEGORY_META[category];
  return (
    <View
      style={[
        styles.box,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: categoryMeta.bg,
        },
      ]}
    >
      <Ionicons
        name={categoryMeta.icon}
        size={Math.round(size * 0.48)}
        color={categoryMeta.color}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    borderWidth: 1,
    overflow: 'hidden',
  },
});
